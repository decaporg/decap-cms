import { afterEach, describe, expect, test, vi } from 'vitest';

import BitbucketBackend from '@/backends/bitbucket/implementation';
import { Cursor, CURSOR_COMPATIBILITY_SYMBOL } from '@/lib/util/index';

import type { CmsBackendInitConfig } from '@/lib/util/index';

function makeConfig(backendOverrides: Record<string, unknown> = {}): CmsBackendInitConfig {
  return {
    backend: {
      name: 'bitbucket',
      repo: 'owner/repo',
      ...backendOverrides,
    },
  } as unknown as CmsBackendInitConfig;
}

describe('bitbucket backend implementation config keys', () => {
  test('defaults api_root to the public Bitbucket API root when unset', () => {
    const backend = new BitbucketBackend(makeConfig());

    expect(backend.apiRoot).toBe('https://api.bitbucket.org/2.0');
  });

  test('reads api_root from backend config when set', () => {
    const backend = new BitbucketBackend(makeConfig({ api_root: 'https://bitbucket.example.com/2.0' }));

    expect(backend.apiRoot).toBe('https://bitbucket.example.com/2.0');
  });

  test('defaults auth_type to an empty string when unset', () => {
    const backend = new BitbucketBackend(makeConfig());

    expect(backend.authType).toBe('');
  });

  test('reads auth_type from backend config when set', () => {
    const backend = new BitbucketBackend(makeConfig({ auth_type: 'implicit' }));

    expect(backend.authType).toBe('implicit');
  });
});

/**
 * Stubs the API surface the read path uses, so the seam shape is asserted
 * without going near Bitbucket HTTP.
 */
function backendWithApi(api: Record<string, unknown>) {
  const backend = new BitbucketBackend(makeConfig());
  backend.api = {
    defaultBranchCommitSha: vi.fn(() => Promise.resolve('head-sha')),
    readFileMetadata: vi.fn(() => Promise.resolve({ author: 'Ada Lovelace', updatedOn: '2026-01-02T03:04:05Z' })),
    readFile: vi.fn((_path: string, id: string | null) => Promise.resolve(`content of ${id}`)),
    ...api,
  } as never;
  return backend;
}

describe('bitbucket backend entry reads', () => {
  test('returns folder entries as raw content with a structured author', async () => {
    const cursor = Cursor.create({ actions: ['next'], meta: { page: 1 } });
    const backend = backendWithApi({
      listFiles: vi.fn(() =>
        Promise.resolve({
          entries: [
            { id: 'sha-a', path: 'posts/a.md' },
            { id: 'sha-img', path: 'posts/cover.png' },
          ],
          cursor,
        })
      ),
    });

    const entries = await backend.entriesByFolder('posts', 'md', 1);

    // Spread drops the cursor-compatibility symbol the array also carries.
    expect([...entries]).toEqual([
      {
        file: {
          path: 'posts/a.md',
          id: 'sha-a',
          author: { name: 'Ada Lovelace' },
          updatedOn: '2026-01-02T03:04:05Z',
        },
        content: { kind: 'raw', raw: 'content of sha-a' },
      },
    ]);
    expect(entries[CURSOR_COMPATIBILITY_SYMBOL].meta?.['extension']).toBe('md');
  });

  test('reads folder entries at the default branch head', async () => {
    const readFile = vi.fn((_path: string, id: string | null) => Promise.resolve(`content of ${id}`));
    const backend = backendWithApi({
      readFile,
      listFiles: vi.fn(() =>
        Promise.resolve({
          entries: [{ id: 'sha-a', path: 'posts/a.md' }],
          cursor: Cursor.create({ actions: [] }),
        })
      ),
    });

    await backend.entriesByFolder('posts', 'md', 1);

    expect(readFile).toHaveBeenCalledWith('posts/a.md', 'sha-a', { head: 'head-sha' });
  });

  test('returns named files as raw content', async () => {
    const backend = backendWithApi({});

    await expect(backend.entriesByFiles([{ path: 'pages/about.md', id: 'sha-about' }])).resolves
      .toEqual([
        {
          file: {
            path: 'pages/about.md',
            id: 'sha-about',
            author: { name: 'Ada Lovelace' },
            updatedOn: '2026-01-02T03:04:05Z',
          },
          content: { kind: 'raw', raw: 'content of sha-about' },
        },
      ]);
  });

  test('returns a single entry as raw content, reporting no revision id', async () => {
    const backend = backendWithApi({
      readFile: vi.fn(() => Promise.resolve('# Hello')),
    });

    await expect(backend.getEntry('posts/a.md')).resolves.toEqual({
      file: { path: 'posts/a.md', id: null },
      content: { kind: 'raw', raw: '# Hello' },
    });
  });

  test('traverseCursor returns the next page as raw entries, keeping the extension filter', async () => {
    const backend = backendWithApi({
      traverseCursor: vi.fn(() =>
        Promise.resolve({
          entries: [
            { id: 'sha-b', path: 'posts/b.md' },
            { id: 'sha-img', path: 'posts/cover.png' },
          ],
          cursor: Cursor.create({ actions: ['prev'], meta: { page: 2 } }),
        })
      ),
    });

    const { entries, cursor } = await backend.traverseCursor(
      Cursor.create({ actions: ['next'], meta: { page: 1, extension: 'md' } }),
      'next',
    );

    expect(entries).toEqual([
      {
        file: {
          path: 'posts/b.md',
          id: 'sha-b',
          author: { name: 'Ada Lovelace' },
          updatedOn: '2026-01-02T03:04:05Z',
        },
        content: { kind: 'raw', raw: 'content of sha-b' },
      },
    ]);
    expect(cursor.meta?.['extension']).toBe('md');
  });
});

const BITBUCKET = 'https://api.bitbucket.org/2.0';

const expiredTokenResponse = {
  type: 'error',
  error: { message: 'Access token expired. Use your refresh token to obtain a new access token.' },
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function authorizationOf(init: RequestInit | undefined) {
  return new Headers(init?.headers).get('Authorization');
}

// decaporg #8076
describe('bitbucket backend token refresh', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('recovers a later API request after a token refresh has failed', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(
        authorizationOf(init) === 'Bearer NEW_TOKEN'
          ? jsonResponse({ username: 'user' })
          : jsonResponse(expiredTokenResponse, 401),
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    const updateUserCredentials = vi.fn();
    const refresh = vi
      .fn()
      .mockRejectedValueOnce(new Error('Temporary token endpoint failure'))
      .mockResolvedValue({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' });
    const backend = new BitbucketBackend(makeConfig(), { updateUserCredentials } as never);
    backend.token = 'EXPIRED_TOKEN';
    backend.refreshToken = 'REFRESH_TOKEN';
    backend.authenticator = { refresh } as never;

    await expect(backend.apiRequestFunction(`${BITBUCKET}/user`)).rejects.toThrow('Temporary token endpoint failure');
    expect(updateUserCredentials).not.toHaveBeenCalled();

    const response = await backend.apiRequestFunction(`${BITBUCKET}/user`);

    expect(response.status).toBe(200);
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(await backend.getToken()).toBe('NEW_TOKEN');
    expect(updateUserCredentials).toHaveBeenCalledExactlyOnceWith({
      token: 'NEW_TOKEN',
      refresh_token: 'NEW_REFRESH_TOKEN',
    });
  });
});

// decaporg #8077
describe('bitbucket backend default branch', () => {
  const repoUrl = `${BITBUCKET}/repositories/owner/repo`;

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Answers like Bitbucket does: only a valid Bearer token can read the private
  // repository, and any other Authorization header is treated as anonymous.
  function stubBitbucket({ validToken, expiredToken }: { validToken: string, expiredToken?: string }) {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        const path = url.split('?')[0];
        const authorization = authorizationOf(init);
        if (expiredToken && authorization === `Bearer ${expiredToken}`) {
          return Promise.resolve(jsonResponse(expiredTokenResponse, 401));
        }
        if (path === repoUrl) {
          return Promise.resolve(
            authorization === `Bearer ${validToken}`
              ? jsonResponse({ type: 'repository', mainbranch: { name: 'main', type: 'branch' } })
              : jsonResponse({ type: 'error', error: { message: 'You may not have access to this repository' } }, 404),
          );
        }
        if (path === `${BITBUCKET}/user`) {
          return Promise.resolve(
            jsonResponse({
              username: 'user',
              display_name: 'User',
              links: { avatar: { href: 'https://example.com/avatar.png' } },
            }),
          );
        }
        return Promise.reject(new Error(`unexpected request to ${url}`));
      }),
    );
  }

  test('reads the default branch of a private repository with the user token', async () => {
    stubBitbucket({ validToken: 'TOKEN' });
    const backend = new BitbucketBackend(makeConfig());

    await expect(
      backend.authenticate({ token: 'TOKEN', refresh_token: 'REFRESH_TOKEN' }),
    ).resolves.toMatchObject({ login: 'user' });

    expect(backend.branch).toBe('main');
    expect(backend.api!.branch).toBe('main');
  });

  test('refreshes an expired token before reading the default branch', async () => {
    stubBitbucket({ validToken: 'NEW_TOKEN', expiredToken: 'EXPIRED_TOKEN' });
    const refresh = vi.fn().mockResolvedValue({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' });
    const backend = new BitbucketBackend(makeConfig());
    backend.authenticator = { refresh } as never;

    const user = await backend.authenticate({ token: 'EXPIRED_TOKEN', refresh_token: 'REFRESH_TOKEN' });

    expect(refresh).toHaveBeenCalledExactlyOnceWith({ provider: 'bitbucket', refresh_token: 'REFRESH_TOKEN' });
    expect(backend.api!.branch).toBe('main');
    // The returned user is stored by core, so it must carry the refreshed credentials.
    expect(user).toMatchObject({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' });
  });
});
