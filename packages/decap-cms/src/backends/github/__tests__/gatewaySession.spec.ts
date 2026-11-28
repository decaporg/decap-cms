import { describe, expect, it, vi } from 'vitest';

import API from '@/backends/github/API';
import { gatewayCredentials, GatewaySession, gatewaySiteId, REFRESH_MARGIN_MS } from '@/backends/github/gatewaySession';
import GitHubImplementation from '@/backends/github/implementation';
import { NetlifyError } from '@/lib/auth/index';
import { AccessTokenError } from '@/lib/util/index';

const NOW = 1_800_000_000_000;
const HOUR = 60 * 60_000;

function session(overrides: Partial<ConstructorParameters<typeof GatewaySession>[0]> = {}) {
  const refresh = vi.fn(async () => ({ token: 'ghu_new', refresh_token: 'ghr_new', expires_in: 28800 }));
  const updateUserCredentials = vi.fn();
  const onSessionExpired = vi.fn();
  const instance = new GatewaySession({
    baseUrl: 'https://auth.example.com',
    siteId: 'cms.example.com',
    updateUserCredentials,
    onSessionExpired,
    now: () => NOW,
    authenticator: { refresh } as never,
    ...overrides,
  });
  return { instance, refresh, updateUserCredentials, onSessionExpired };
}

describe('gatewayCredentials', () => {
  it('turns expires_in into an absolute expires_at', () => {
    expect(gatewayCredentials({ token: 't', refresh_token: 'r', expires_in: 60, provider: 'github' }, NOW)).toEqual({
      token: 't',
      refresh_token: 'r',
      expires_at: NOW + 60_000,
      provider: 'github',
    });
  });

  it('leaves a non-expiring OAuth App token alone', () => {
    expect(gatewayCredentials({ token: 't', provider: 'github' }, NOW)).toEqual({ token: 't', provider: 'github' });
  });
});

describe('gatewaySiteId', () => {
  it('uses site_domain, else the host the CMS runs on, localhost included', () => {
    expect(gatewaySiteId('cms.example.com')).toBe('cms.example.com');
    expect(gatewaySiteId(undefined)).toBe(document.location.hostname);
  });
});

describe('GatewaySession', () => {
  it('returns a non-expiring token without refreshing', async () => {
    const { instance, refresh } = session();
    instance.start({ token: 'gho_token' });
    expect(await instance.freshToken()).toBe('gho_token');
    expect(refresh).not.toHaveBeenCalled();
    expect(instance.credentials()).toEqual({});
  });

  it('keeps a token that is far from its expiry', async () => {
    const { instance, refresh } = session();
    instance.start({ token: 'ghu_old', refresh_token: 'ghr_old', expires_at: NOW + HOUR } as never);
    expect(await instance.freshToken()).toBe('ghu_old');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes a token close to its expiry once for concurrent callers and stores the new pair', async () => {
    const { instance, refresh, updateUserCredentials } = session();
    instance.start({ token: 'ghu_old', refresh_token: 'ghr_old', expires_at: NOW + REFRESH_MARGIN_MS - 1 } as never);

    const tokens = await Promise.all([instance.freshToken(), instance.freshToken(), instance.freshToken()]);

    expect(tokens).toEqual(['ghu_new', 'ghu_new', 'ghu_new']);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledWith({ provider: 'github', refresh_token: 'ghr_old' });
    expect(updateUserCredentials).toHaveBeenCalledWith({
      token: 'ghu_new',
      refresh_token: 'ghr_new',
      expires_at: NOW + 28800 * 1000,
    });
  });

  it('adopts a pair another tab already rotated instead of spending the old refresh token', async () => {
    const { instance, refresh } = session({
      retrieveUserCredentials: () =>
        ({ token: 'ghu_other_tab', refresh_token: 'ghr_other', expires_at: NOW + HOUR }) as never,
    });
    instance.start({ token: 'ghu_old', refresh_token: 'ghr_old', expires_at: NOW - 1 } as never);

    expect(await instance.freshToken()).toBe('ghu_other_tab');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('ends the session when the gateway refuses the refresh token', async () => {
    const refresh = vi.fn(async () => {
      throw new NetlifyError({ message: 'bad_refresh_token' });
    });
    const { instance, onSessionExpired } = session({ authenticator: { refresh } as never });
    instance.start({ token: 'ghu_old', refresh_token: 'ghr_old', expires_at: NOW - 1 } as never);

    await expect(instance.freshToken()).rejects.toBeInstanceOf(AccessTokenError);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when the gateway cannot be reached, so a later call retries', async () => {
    const refresh = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ token: 'ghu_new', refresh_token: 'ghr_new', expires_in: 28800 });
    const { instance, onSessionExpired } = session({ authenticator: { refresh } as never });
    instance.start({ token: 'ghu_old', refresh_token: 'ghr_old', expires_at: NOW - 1 } as never);

    await expect(instance.freshToken()).rejects.toBeInstanceOf(TypeError);
    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(await instance.freshToken()).toBe('ghu_new');
  });

  it('ends an expired session that has no refresh token', async () => {
    const { instance, onSessionExpired, refresh } = session();
    instance.start({ token: 'ghu_old', expires_at: NOW - 1 } as never);
    await expect(instance.freshToken()).rejects.toBeInstanceOf(AccessTokenError);
    expect(onSessionExpired).toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('GitHub backend with auth_type: gateway', () => {
  const config = {
    backend: { name: 'github', repo: 'owner/repo', auth_type: 'gateway', base_url: 'https://auth.example.com' },
  } as never;

  it('needs a base_url', () => {
    expect(
      () =>
        new GitHubImplementation({ backend: { name: 'github', repo: 'owner/repo', auth_type: 'gateway' } } as never),
    ).toThrow(/base_url/);
  });

  it('only sets up a gateway session for auth_type: gateway', () => {
    expect(new GitHubImplementation(config).gatewaySession).toBeInstanceOf(GatewaySession);
    expect(
      new GitHubImplementation({ backend: { name: 'github', repo: 'owner/repo' } } as never).gatewaySession,
    ).toBeUndefined();
  });

  it('getToken refreshes through the session, and ensureFreshSession does too', async () => {
    const backend = new GitHubImplementation(config);
    const freshToken = vi.spyOn(backend.gatewaySession!, 'freshToken').mockResolvedValue('ghu_new');
    backend.token = 'ghu_old';

    expect(await backend.getToken()).toBe('ghu_new');
    await backend.ensureFreshSession();
    expect(freshToken).toHaveBeenCalledTimes(2);
  });
});

describe('github API tokenProvider', () => {
  it('asks for the token before every request', async () => {
    const tokenProvider = vi.fn().mockResolvedValueOnce('one').mockResolvedValueOnce('two');
    const api = new API({
      repo: 'owner/repo',
      squashMerges: false,
      initialWorkflowStatus: '',
      cmsLabelPrefix: '',
      getUser: vi.fn(),
      tokenProvider,
    });

    expect((await api.requestHeaders()).Authorization).toBe('token one');
    expect((await api.requestHeaders()).Authorization).toBe('token two');
  });
});
