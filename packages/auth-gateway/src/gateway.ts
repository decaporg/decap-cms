import { renderPopupPage } from './html.js';
import { randomToken, signState, verifyState } from './state.js';

export interface GitHubProviderOptions {
  /** Client ID of the GitHub OAuth App or GitHub App that signs editors in. */
  clientId: string;
  clientSecret: string;
  /**
   * Where GitHub's OAuth pages live. Defaults to `https://github.com`; set it
   * to the instance URL for GitHub Enterprise Server.
   */
  baseUrl?: string;
}

/**
 * The exact origins (`https://cms.example.com`, no path) a site's CMS runs on.
 * A list applies to every site; a function is called with the `site_id` the
 * CMS sends, so a hosted gateway can look sites up, and returns an empty list
 * for an unknown site.
 */
export type AllowedOrigins =
  | readonly string[]
  | ((siteId: string) => readonly string[] | Promise<readonly string[]>);

export interface GatewayOptions {
  github: GitHubProviderOptions;
  /** Signs the OAuth state. At least 32 characters, kept secret, stable across instances. */
  secret: string;
  allowedOrigins: AllowedOrigins;
  /**
   * The callback URL registered on the GitHub app. Defaults to
   * `<request origin><basePath>/callback`, which is only right when the
   * gateway sees its public origin (no TLS-terminating proxy rewriting it).
   */
  callbackUrl?: string;
  /** Path prefix the gateway is mounted under, e.g. `/oauth`. Default: none. */
  basePath?: string;
  /** Scopes the CMS may ask for. Default `repo` and `public_repo`. */
  scopes?: readonly string[];
  /** Injected for tests. */
  fetch?: typeof fetch;
  /** Injected for tests. */
  now?: () => number;
}

export type GatewayHandler = (request: Request) => Promise<Response>;

const PROVIDER = 'github';
const STATE_COOKIE = 'decap_gw_state';
const DEFAULT_SCOPES = ['repo', 'public_repo'];
const SITE_ID_PATTERN = /^[A-Za-z0-9._:-]{1,253}$/;

interface TokenResult {
  token: string;
  refresh_token?: string;
  expires_in?: number;
}

class GatewayError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

function trimSlashes(value: string) {
  return value.replace(/^\/+|\/+$/g, '');
}

function assertOrigin(origin: string) {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new Error(`allowedOrigins: "${origin}" is not a URL`);
  }
  if (parsed.origin !== origin) {
    throw new Error(`allowedOrigins: "${origin}" must be a bare origin such as "${parsed.origin}"`);
  }
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie');
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

function json(body: unknown, status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  });
}

function htmlHeaders(nonce: string): Record<string, string> {
  return {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    // No Cross-Origin-Opener-Policy: `same-origin` would cut the popup off
    // from window.opener and the hand-over could never happen.
    'content-security-policy':
      `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  };
}

/**
 * Creates the gateway as a fetch handler: `(Request) => Promise<Response>`.
 * Mount it on Cloudflare Workers, Deno, Bun or any runtime with the Fetch
 * API; `@decap/auth-gateway/node` adapts it to `node:http`.
 *
 * Routes, under `basePath`:
 * - `GET /auth?provider=github&site_id=...&scope=repo`: starts the login in the popup.
 * - `GET /callback`: GitHub's redirect target; hands the token to the CMS.
 * - `POST /auth/refresh?provider=github&site_id=...`: trades a refresh token for a new access token.
 * - `GET /health`
 */
export function createGateway(options: GatewayOptions): GatewayHandler {
  if (!options.github?.clientId || !options.github?.clientSecret) {
    throw new Error('github.clientId and github.clientSecret are required');
  }
  if (!options.secret || options.secret.length < 32) {
    throw new Error('secret must be at least 32 characters');
  }
  if (Array.isArray(options.allowedOrigins)) {
    if (options.allowedOrigins.length === 0) throw new Error('allowedOrigins must not be empty');
    options.allowedOrigins.forEach(assertOrigin);
  } else if (typeof options.allowedOrigins !== 'function') {
    throw new Error('allowedOrigins must be a list of origins or a function');
  }

  const doFetch = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  const basePath = options.basePath ? `/${trimSlashes(options.basePath)}` : '';
  const githubBase = (options.github.baseUrl ?? 'https://github.com').replace(/\/+$/, '');
  const allowedScopes = new Set(options.scopes ?? DEFAULT_SCOPES);
  const cookiePath = basePath || '/';

  async function originsFor(siteId: string): Promise<readonly string[]> {
    const { allowedOrigins } = options;
    if (typeof allowedOrigins === 'function') {
      const origins = await allowedOrigins(siteId);
      // A lookup that returns something malformed fails closed.
      return origins.filter(origin => {
        try {
          return new URL(origin).origin === origin;
        } catch {
          return false;
        }
      });
    }
    return allowedOrigins as readonly string[];
  }

  function callbackUrl(request: Request) {
    return options.callbackUrl ?? `${new URL(request.url).origin}${basePath}/callback`;
  }

  function readSiteId(url: URL): string {
    const siteId = url.searchParams.get('site_id') ?? '';
    if (!SITE_ID_PATTERN.test(siteId)) throw new GatewayError('Missing or invalid site_id');
    return siteId;
  }

  function readProvider(url: URL) {
    if (url.searchParams.get('provider') !== PROVIDER) {
      throw new GatewayError('Unsupported provider: this gateway signs in with github');
    }
  }

  function readScope(url: URL): string {
    const requested = (url.searchParams.get('scope') ?? 'repo').split(/[\s,]+/).filter(Boolean);
    const rejected = requested.filter(scope => !allowedScopes.has(scope));
    if (rejected.length > 0 || requested.length === 0) {
      throw new GatewayError(`Scope not allowed: ${rejected.join(', ') || '(none)'}`);
    }
    return requested.join(' ');
  }

  async function exchange(params: Record<string, string>): Promise<TokenResult> {
    const response = await doFetch(`${githubBase}/login/oauth/access_token`, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: options.github.clientId,
        client_secret: options.github.clientSecret,
        ...params,
      }).toString(),
    });
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    // GitHub answers OAuth errors with a 200 and an `error` field.
    if (!response.ok || !body || typeof body.access_token !== 'string' || body.error) {
      const description = typeof body?.error_description === 'string' ? body.error_description : undefined;
      throw new GatewayError(description ?? 'GitHub did not issue a token', 502);
    }
    const result: TokenResult = { token: body.access_token };
    if (typeof body.refresh_token === 'string') result.refresh_token = body.refresh_token;
    if (typeof body.expires_in === 'number') result.expires_in = body.expires_in;
    return result;
  }

  function popupResponse(
    kind: 'success' | 'error',
    data: Record<string, unknown>,
    allowedOrigins: readonly string[],
    status: number,
  ) {
    const nonce = randomToken(16);
    const body = renderPopupPage({
      provider: PROVIDER,
      message: `authorization:${PROVIDER}:${kind}:${JSON.stringify(data)}`,
      allowedOrigins,
      status: kind === 'success' ? 'Signed in. Returning to the CMS...' : `Sign-in failed: ${String(data.message)}`,
      nonce,
    });
    const headers = new Headers(htmlHeaders(nonce));
    headers.append('set-cookie', `${STATE_COOKIE}=; Path=${cookiePath}; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
    return new Response(body, { status, headers });
  }

  async function startLogin(request: Request, url: URL): Promise<Response> {
    readProvider(url);
    const siteId = readSiteId(url);
    const scope = readScope(url);
    if ((await originsFor(siteId)).length === 0) {
      throw new GatewayError(`Unknown site: ${siteId}`, 403);
    }

    const nonce = randomToken();
    const state = await signState({ n: nonce, s: siteId, t: now() }, options.secret);
    const authorize = new URL(`${githubBase}/login/oauth/authorize`);
    authorize.searchParams.set('client_id', options.github.clientId);
    authorize.searchParams.set('redirect_uri', callbackUrl(request));
    authorize.searchParams.set('scope', scope);
    authorize.searchParams.set('state', state);
    authorize.searchParams.set('allow_signup', 'false');

    return new Response(null, {
      status: 302,
      headers: {
        location: authorize.toString(),
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        'set-cookie': `${STATE_COOKIE}=${nonce}; Path=${cookiePath}; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  async function finishLogin(request: Request, url: URL): Promise<Response> {
    const state = await verifyState(url.searchParams.get('state') ?? '', options.secret, now());
    const cookieNonce = readCookie(request, STATE_COOKIE);
    if (!state || !cookieNonce || cookieNonce !== state.n) {
      // Without a trusted state there is no site, so no origin to tell: the
      // popup shows the error and the CMS sees the window close.
      return popupResponse('error', { message: 'The sign-in link expired. Please try again.' }, [], 400);
    }

    const origins = await originsFor(state.s);
    const githubError = url.searchParams.get('error');
    if (githubError) {
      const message = url.searchParams.get('error_description') ?? githubError;
      return popupResponse('error', { message }, origins, 400);
    }
    const code = url.searchParams.get('code');
    if (!code) return popupResponse('error', { message: 'GitHub returned no code' }, origins, 400);

    try {
      const result = await exchange({ code, redirect_uri: callbackUrl(request) });
      return popupResponse('success', { ...result, provider: PROVIDER }, origins, 200);
    } catch (error) {
      const message = error instanceof GatewayError ? error.message : 'Sign-in failed';
      return popupResponse('error', { message }, origins, 502);
    }
  }

  async function refresh(request: Request, url: URL): Promise<Response> {
    readProvider(url);
    const siteId = readSiteId(url);
    const origin = request.headers.get('origin');
    const origins = await originsFor(siteId);
    if (!origin || !origins.includes(origin)) {
      throw new GatewayError('Origin not allowed for this site', 403);
    }
    const cors = { 'access-control-allow-origin': origin, vary: 'Origin' };

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          'access-control-allow-methods': 'POST',
          'access-control-allow-headers': 'content-type',
          'access-control-max-age': '600',
        },
      });
    }

    const form = new URLSearchParams(await request.text());
    const refreshToken = form.get('refresh_token');
    if (!refreshToken) return json({ message: 'Missing refresh_token' }, 400, cors);
    try {
      const result = await exchange({ grant_type: 'refresh_token', refresh_token: refreshToken });
      return json({ ...result, provider: PROVIDER }, 200, cors);
    } catch (error) {
      const message = error instanceof GatewayError ? error.message : 'Refresh failed';
      return json({ message }, 401, cors);
    }
  }

  return async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (basePath && url.pathname !== basePath && !url.pathname.startsWith(`${basePath}/`)) {
      return json({ message: 'Not found' }, 404);
    }
    const route = `/${trimSlashes(url.pathname.slice(basePath.length))}`;

    try {
      if (route === '/health' && request.method === 'GET') return json({ ok: true }, 200);
      if (route === '/auth' && request.method === 'GET') return await startLogin(request, url);
      if (route === '/callback' && request.method === 'GET') return await finishLogin(request, url);
      if (route === '/auth/refresh' && (request.method === 'POST' || request.method === 'OPTIONS')) {
        return await refresh(request, url);
      }
      return json({ message: 'Not found' }, 404);
    } catch (error) {
      if (error instanceof GatewayError) return json({ message: error.message }, error.status);
      console.error('[decap-auth-gateway]', error);
      return json({ message: 'Internal error' }, 500);
    }
  };
}
