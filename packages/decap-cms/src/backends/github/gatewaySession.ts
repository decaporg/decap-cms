import { NetlifyAuthenticator, NetlifyError } from '@/lib/auth/index';
import { AccessTokenError } from '@/lib/util/index';

import type { NetlifyAuthResult } from '@/lib/auth/index';
import type { CmsCredentials } from '@/lib/util/index';

/**
 * `auth_type: gateway`: editors sign in with GitHub through a Decap sign-in
 * gateway (`@decap/auth-gateway`, or a hosted one) instead of Netlify's OAuth
 * provider. The login popup speaks the same protocol, so the
 * `NetlifyAuthenticator` drives it; what is new is that a gateway backed by a
 * GitHub App hands out expiring user tokens with a refresh token, and this
 * class keeps that token fresh.
 */

/** Refresh this long before the token expires, so no request races the expiry. */
export const REFRESH_MARGIN_MS = 5 * 60_000;

/** The gateway's `site_id`: the configured `site_domain`, or the host the CMS runs on. */
export function gatewaySiteId(siteDomain: string | undefined): string {
  return siteDomain || document.location.hostname;
}

/**
 * Turns what the gateway posts back (`token`, and for expiring tokens
 * `refresh_token` and `expires_in` in seconds) into stored credentials, with
 * the expiry as an absolute time so it survives a reload.
 */
export function gatewayCredentials(result: NetlifyAuthResult, now = Date.now()): GatewayCredentials {
  const { expires_in: expiresIn, ...rest } = result;
  const credentials: GatewayCredentials = { ...rest, token: result.token as string };
  if (typeof expiresIn === 'number' && expiresIn > 0) {
    credentials.expires_at = now + expiresIn * 1000;
  }
  return credentials;
}

/** Credentials of a gateway sign-in. `expires_at` (ms since the epoch) is set for expiring tokens. */
export type GatewayCredentials = NetlifyAuthResult & {
  token: string,
  refresh_token?: string,
  expires_at?: number,
};

type Refresher = Pick<NetlifyAuthenticator, 'refresh'>;

export interface GatewaySessionOptions {
  baseUrl: string;
  authEndpoint?: string | undefined;
  siteId: string;
  updateUserCredentials?: ((credentials: CmsCredentials) => void) | undefined;
  /** The stored credentials as they are now: another tab may have rotated them. */
  retrieveUserCredentials?: (() => CmsCredentials | null) | undefined;
  /** Called once when the refresh token is refused, so core can offer a new login. */
  onSessionExpired?: (() => void) | undefined;
  now?: () => number;
  authenticator?: Refresher;
}

export class GatewaySession {
  token = '';
  refreshToken: string | undefined;
  expiresAt: number | undefined;
  private refreshing: Promise<string> | undefined;
  private readonly now: () => number;
  private authenticator: Refresher | undefined;

  constructor(private readonly options: GatewaySessionOptions) {
    this.now = options.now ?? Date.now;
    this.authenticator = options.authenticator;
  }

  start(credentials: CmsCredentials) {
    const { token, refresh_token: refreshToken, expires_at: expiresAt } = credentials as CmsCredentials & {
      expires_at?: unknown,
    };
    this.token = token as string;
    this.refreshToken = typeof refreshToken === 'string' ? refreshToken : undefined;
    this.expiresAt = typeof expiresAt === 'number' ? expiresAt : undefined;
  }

  /** What to keep in the stored user, so a reload resumes the refresh schedule. */
  credentials(): { refresh_token?: string, expires_at?: number } {
    return {
      ...(this.refreshToken ? { refresh_token: this.refreshToken } : {}),
      ...(this.expiresAt ? { expires_at: this.expiresAt } : {}),
    };
  }

  private needsRefresh() {
    return this.expiresAt !== undefined && this.expiresAt - this.now() <= REFRESH_MARGIN_MS;
  }

  /**
   * The access token to send now. A token from an OAuth App never expires and
   * is returned as is; an expiring one is refreshed when it is close to its
   * expiry, once, however many requests ask at the same time.
   */
  async freshToken(): Promise<string> {
    if (this.refreshing) return this.refreshing;
    if (!this.needsRefresh()) return this.token;
    this.refreshing = this.refresh().finally(() => {
      this.refreshing = undefined;
    });
    return this.refreshing;
  }

  private adoptNewerStoredCredentials() {
    const stored = this.options.retrieveUserCredentials?.() as (CmsCredentials & { expires_at?: unknown }) | null;
    if (
      stored
      && typeof stored.token === 'string'
      && typeof stored.expires_at === 'number'
      && stored.expires_at > (this.expiresAt ?? 0)
    ) {
      this.start(stored);
    }
  }

  private async refresh(): Promise<string> {
    // GitHub refresh tokens are single-use: if another tab already spent ours,
    // it stored the new pair, and that is the one to use.
    this.adoptNewerStoredCredentials();
    if (!this.needsRefresh()) return this.token;

    if (!this.refreshToken) {
      this.options.onSessionExpired?.();
      throw new AccessTokenError('The GitHub session expired. Please log in again.');
    }

    if (!this.authenticator) {
      this.authenticator = new NetlifyAuthenticator({
        base_url: this.options.baseUrl,
        auth_endpoint: this.options.authEndpoint,
        site_id: this.options.siteId,
      });
    }

    let result: NetlifyAuthResult | undefined;
    try {
      result = (await this.authenticator.refresh({
        provider: 'github',
        refresh_token: this.refreshToken,
      })) as NetlifyAuthResult | undefined;
    } catch (error) {
      // The gateway could not be reached: the refresh token is unspent, so a
      // later request (or the session listener's next check) tries again.
      if (!(error instanceof NetlifyError)) throw error;
      result = undefined;
    }
    if (!result || typeof result.token !== 'string') {
      this.options.onSessionExpired?.();
      throw new AccessTokenError('The GitHub session expired. Please log in again.');
    }

    this.start(gatewayCredentials(result, this.now()));
    this.options.updateUserCredentials?.({ token: this.token, ...this.credentials() });
    return this.token;
  }
}
