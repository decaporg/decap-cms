import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

import { createGateway } from '../gateway.js';
import { signState } from '../state.js';

import type { GatewayOptions } from '../gateway.js';

const SECRET = 'x'.repeat(40);
const CMS = 'https://cms.example.com';
const GATEWAY = 'https://auth.example.com';
const NOW = 1_800_000_000_000;

function tokenResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function setup(overrides: Partial<GatewayOptions> = {}) {
  const fetchMock = vi.fn<typeof fetch>(async () => tokenResponse({ access_token: 'gho_token', token_type: 'bearer' }));
  const handler = createGateway({
    github: { clientId: 'client-id', clientSecret: 'client-secret' },
    secret: SECRET,
    allowedOrigins: [CMS],
    fetch: fetchMock,
    now: () => NOW,
    ...overrides,
  });
  return { handler, fetchMock };
}

async function startLogin(
  handler: (request: Request) => Promise<Response>,
  query = 'provider=github&site_id=cms.example.com&scope=repo',
) {
  const response = await handler(new Request(`${GATEWAY}/auth?${query}`));
  const location = new URL(response.headers.get('location') ?? '', 'https://invalid');
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0];
  return { response, location, cookie, state: location.searchParams.get('state') ?? '' };
}

function callback(handler: (request: Request) => Promise<Response>, query: string, cookie?: string) {
  return handler(new Request(`${GATEWAY}/callback?${query}`, cookie ? { headers: { cookie } } : {}));
}

/** Runs the popup page's script against a fake opener and returns what it posted. */
function runPopup(html: string, echo: { origin: string, fromOpener?: boolean, data?: string }) {
  const script = /<script nonce="[^"]+">([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (!script) throw new Error('no script in page');
  const posted: Array<{ message: unknown, target: string }> = [];
  let listener: ((event: unknown) => void) | undefined;
  const opener = { postMessage: (message: unknown, target: string) => posted.push({ message, target }) };
  const window = {
    opener,
    addEventListener: (_type: string, fn: (event: unknown) => void) => {
      listener = fn;
    },
  };
  const document = { getElementById: () => ({ textContent: '' }) };
  vm.runInNewContext(script, { window, document });
  listener?.({
    source: echo.fromOpener === false ? {} : opener,
    origin: echo.origin,
    data: echo.data ?? 'authorizing:github',
  });
  return posted;
}

describe('createGateway options', () => {
  it('rejects a short secret, missing client credentials and malformed origins', () => {
    const base = { github: { clientId: 'a', clientSecret: 'b' }, secret: SECRET, allowedOrigins: [CMS] };
    expect(() => createGateway({ ...base, secret: 'short' })).toThrow(/secret/);
    expect(() => createGateway({ ...base, github: { clientId: '', clientSecret: 'b' } })).toThrow(/clientId/);
    expect(() => createGateway({ ...base, allowedOrigins: [] })).toThrow(/empty/);
    expect(() => createGateway({ ...base, allowedOrigins: ['https://cms.example.com/admin'] })).toThrow(/bare origin/);
  });
});

describe('GET /auth', () => {
  it('redirects to GitHub with a signed state and sets the state cookie', async () => {
    const { handler } = setup();
    const { response, location, cookie } = await startLogin(handler);

    expect(response.status).toBe(302);
    expect(location.origin + location.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(location.searchParams.get('client_id')).toBe('client-id');
    expect(location.searchParams.get('redirect_uri')).toBe(`${GATEWAY}/callback`);
    expect(location.searchParams.get('scope')).toBe('repo');
    expect(cookie).toMatch(/^decap_gw_state=.+/);
    expect(response.headers.get('set-cookie')).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    // The cookie holds the state's nonce, not the whole state.
    expect(location.searchParams.get('state')).not.toContain(cookie.split('=')[1]!);
  });

  it('uses the configured callback URL and GitHub Enterprise base URL', async () => {
    const { handler } = setup({
      callbackUrl: 'https://public.example.com/oauth/callback',
      github: { clientId: 'client-id', clientSecret: 's', baseUrl: 'https://github.corp.example/' },
    });
    const { location } = await startLogin(handler);
    expect(location.origin).toBe('https://github.corp.example');
    expect(location.searchParams.get('redirect_uri')).toBe('https://public.example.com/oauth/callback');
  });

  it('refuses unknown sites, other providers, bad site ids and scopes outside the allowlist', async () => {
    const { handler } = setup({ allowedOrigins: siteId => (siteId === 'known' ? [CMS] : []) });
    const status = async (query: string) => (await handler(new Request(`${GATEWAY}/auth?${query}`))).status;

    expect(await status('provider=github&site_id=known&scope=repo')).toBe(302);
    expect(await status('provider=github&site_id=unknown&scope=repo')).toBe(403);
    expect(await status('provider=gitlab&site_id=known&scope=repo')).toBe(400);
    expect(await status('provider=github&site_id=%3Cbad%3E&scope=repo')).toBe(400);
    expect(await status('provider=github&site_id=known&scope=admin:org')).toBe(400);
    expect(await status('provider=github&site_id=known&scope=repo,admin:org')).toBe(400);
  });
});

describe('GET /callback', () => {
  it('exchanges the code and posts the token only to an allowed origin', async () => {
    const { handler, fetchMock } = setup();
    const { state, cookie } = await startLogin(handler);
    const response = await callback(handler, `code=abc&state=${encodeURIComponent(state)}`, cookie);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-security-policy')).toMatch(/script-src 'nonce-/);
    expect(response.headers.get('set-cookie')).toMatch(/decap_gw_state=; .*Max-Age=0/);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://github.com/login/oauth/access_token');
    const body = new URLSearchParams(String(init?.body));
    expect(body.get('code')).toBe('abc');
    expect(body.get('client_secret')).toBe('client-secret');
    expect(body.get('redirect_uri')).toBe(`${GATEWAY}/callback`);

    const html = await response.text();
    const fromCms = runPopup(html, { origin: CMS });
    expect(fromCms).toEqual([
      { message: 'authorizing:github', target: '*' },
      { message: 'authorization:github:success:{"token":"gho_token","provider":"github"}', target: CMS },
    ]);
    // An echo from any other origin, or from a window other than the opener, gets nothing.
    expect(runPopup(html, { origin: 'https://evil.example' })).toHaveLength(1);
    expect(runPopup(html, { origin: CMS, fromOpener: false })).toHaveLength(1);
  });

  it('passes on a refresh token and expiry when GitHub issues expiring tokens', async () => {
    const { handler } = setup({
      fetch: async () => tokenResponse({ access_token: 'ghu_a', refresh_token: 'ghr_b', expires_in: 28800 }),
    });
    const { state, cookie } = await startLogin(handler);
    const html = await (await callback(handler, `code=abc&state=${encodeURIComponent(state)}`, cookie)).text();
    const [, success] = runPopup(html, { origin: CMS });
    expect(JSON.parse(String(success!.message).replace('authorization:github:success:', ''))).toEqual({
      token: 'ghu_a',
      refresh_token: 'ghr_b',
      expires_in: 28800,
      provider: 'github',
    });
  });

  it('refuses a state without the matching cookie, a forged state and an expired one', async () => {
    const { handler, fetchMock } = setup();
    const { state } = await startLogin(handler);

    const noCookie = await callback(handler, `code=abc&state=${encodeURIComponent(state)}`);
    const wrongCookie = await callback(handler, `code=abc&state=${encodeURIComponent(state)}`, 'decap_gw_state=other');
    const forged = await signState({ n: 'n', s: 'cms.example.com', t: NOW }, 'y'.repeat(40));
    const forgedResponse = await callback(handler, `code=abc&state=${encodeURIComponent(forged)}`, 'decap_gw_state=n');
    const expired = await signState({ n: 'n', s: 'cms.example.com', t: NOW - 11 * 60 * 1000 }, SECRET);
    const expiredResponse = await callback(
      handler,
      `code=abc&state=${encodeURIComponent(expired)}`,
      'decap_gw_state=n',
    );

    for (const response of [noCookie, wrongCookie, forgedResponse, expiredResponse]) {
      expect(response.status).toBe(400);
      // No trusted site, so the result goes to no origin at all.
      expect(runPopup(await response.text(), { origin: CMS })).toHaveLength(1);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a denied authorization and a failed exchange to the CMS as errors', async () => {
    const { handler } = setup({
      fetch: async () => tokenResponse({ error: 'bad_verification_code', error_description: 'The code is wrong' }),
    });
    const { state, cookie } = await startLogin(handler);

    const denied = await callback(
      handler,
      `error=access_denied&error_description=Nope&state=${encodeURIComponent(state)}`,
      cookie,
    );
    expect(runPopup(await denied.text(), { origin: CMS })[1]).toEqual({
      message: 'authorization:github:error:{"message":"Nope"}',
      target: CMS,
    });

    const failed = await callback(handler, `code=abc&state=${encodeURIComponent(state)}`, cookie);
    expect(failed.status).toBe(502);
    expect(runPopup(await failed.text(), { origin: CMS })[1]?.message).toBe(
      'authorization:github:error:{"message":"The code is wrong"}',
    );
  });

  it('escapes the token so it cannot break out of the inline script', async () => {
    const { handler } = setup({
      fetch: async () => tokenResponse({ access_token: '</script><script>alert(1)</script>' }),
    });
    const { state, cookie } = await startLogin(handler);
    const html = await (await callback(handler, `code=abc&state=${encodeURIComponent(state)}`, cookie)).text();
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(String(runPopup(html, { origin: CMS })[1]?.message)).toContain('</script><script>alert(1)</script>');
  });
});

describe('POST /auth/refresh', () => {
  function refresh(
    handler: (request: Request) => Promise<Response>,
    origin: string | null,
    body = 'refresh_token=ghr_old',
  ) {
    return handler(
      new Request(`${GATEWAY}/auth/refresh?provider=github&site_id=cms.example.com`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          ...(origin ? { origin } : {}),
        },
        body,
      }),
    );
  }

  it('trades the refresh token for a new token, with CORS for the CMS origin only', async () => {
    const { handler } = setup({
      fetch: async () => tokenResponse({ access_token: 'ghu_new', refresh_token: 'ghr_new', expires_in: 28800 }),
    });
    const response = await refresh(handler, CMS);
    expect(response.status).toBe(200);
    expect(response.headers.get('access-control-allow-origin')).toBe(CMS);
    expect(await response.json()).toEqual({
      token: 'ghu_new',
      refresh_token: 'ghr_new',
      expires_in: 28800,
      provider: 'github',
    });

    expect((await refresh(handler, 'https://evil.example')).status).toBe(403);
    expect((await refresh(handler, null)).status).toBe(403);
    expect((await refresh(handler, CMS, '')).status).toBe(400);
  });

  it('sends the refresh grant to GitHub and answers 401 when GitHub refuses it', async () => {
    const githubFetch = vi.fn<typeof fetch>(async () => tokenResponse({ error: 'bad_refresh_token' }));
    const { handler } = setup({ fetch: githubFetch });
    const response = await refresh(handler, CMS);
    expect(response.status).toBe(401);
    const body = new URLSearchParams(String(githubFetch.mock.calls[0]![1]?.body));
    expect(body.get('grant_type')).toBe('refresh_token');
    expect(body.get('refresh_token')).toBe('ghr_old');
  });

  it('answers the CORS preflight for an allowed origin', async () => {
    const { handler } = setup();
    const response = await handler(
      new Request(`${GATEWAY}/auth/refresh?provider=github&site_id=cms.example.com`, {
        method: 'OPTIONS',
        headers: { origin: CMS },
      }),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(CMS);
  });
});

describe('routing', () => {
  it('serves under a base path and 404s outside it', async () => {
    const { handler } = setup({ basePath: '/oauth/' });
    expect((await handler(new Request(`${GATEWAY}/oauth/health`))).status).toBe(200);
    expect((await handler(new Request(`${GATEWAY}/health`))).status).toBe(404);
    const response = await handler(new Request(`${GATEWAY}/oauth/auth?provider=github&site_id=cms.example.com`));
    const location = new URL(response.headers.get('location')!);
    expect(response.headers.get('set-cookie')).toContain('Path=/oauth;');
    expect(location.searchParams.get('redirect_uri')).toBe(`${GATEWAY}/oauth/callback`);
  });
});
