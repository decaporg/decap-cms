jest.mock('decap-cms-core/src/backend');
import { fromJS } from 'immutable';
import { oneLine, stripIndent } from 'common-tags';
import nock from 'nock';
import { Cursor, localForage, requestWithBackoff } from 'decap-cms-lib-util';

import Gitlab from '../implementation';
import AuthenticationPage from '../AuthenticationPage';

const { Backend, LocalStorageAuthStore } = jest.requireActual('decap-cms-core/src/backend');

function generateEntries(path, length) {
  const entries = Array.from({ length }, (val, idx) => {
    const count = idx + 1;
    const id = `00${count}`.slice(-3);
    const fileName = `test${id}.md`;
    return { id, fileName, filePath: `${path}/${fileName}` };
  });

  return {
    tree: entries.map(({ id, fileName, filePath }) => ({
      id: `d8345753a1d935fa47a26317a503e73e1192d${id}`,
      name: fileName,
      type: 'blob',
      path: filePath,
      mode: '100644',
    })),
    files: entries.reduce(
      (acc, { id, filePath }) => ({
        ...acc,
        [filePath]: stripIndent`
        ---
        title: test ${id}
        ---
        # test ${id}
      `,
      }),
      {},
    ),
  };
}

const manyEntries = generateEntries('many-entries', 500);

const mockRepo = {
  tree: {
    '/': [
      {
        id: '5d0620ebdbc92068a3e866866e928cc373f18429',
        name: 'content',
        type: 'tree',
        path: 'content',
        mode: '040000',
      },
    ],
    content: [
      {
        id: 'b1a200e48be54fde12b636f9563d659d44c206a5',
        name: 'test1.md',
        type: 'blob',
        path: 'content/test1.md',
        mode: '100644',
      },
      {
        id: 'd8345753a1d935fa47a26317a503e73e1192d623',
        name: 'test2.md',
        type: 'blob',
        path: 'content/test2.md',
        mode: '100644',
      },
    ],
    'many-entries': manyEntries.tree,
  },
  files: {
    'content/test1.md': stripIndent`
      ---
      title: test
      ---
      # test
    `,
    'content/test2.md': stripIndent`
      ---
      title: test2
      ---
      # test 2
    `,
    ...manyEntries.files,
  },
};

const resp = {
  user: {
    success: {
      id: 1,
    },
  },
  branch: {
    success: {
      name: 'master',
      commit: {
        id: 1,
      },
    },
  },
  project: {
    success: {
      permissions: {
        project_access: {
          access_level: 30,
        },
      },
      default_branch: 'main',
    },
    readOnly: {
      permissions: {
        project_access: {
          access_level: 10,
        },
      },
    },
  },
};

describe('gitlab backend', () => {
  let authStore;
  let backend;
  const repo = 'foo/bar';
  const defaultConfig = {
    backend: {
      name: 'gitlab',
      repo,
    },
  };
  const collectionContentConfig = {
    name: 'foo',
    folder: 'content',
    fields: [{ name: 'title' }],
    // TODO: folder_based_collection is an internal string, we should not
    // be depending on it here
    type: 'folder_based_collection',
  };
  const collectionManyEntriesConfig = {
    name: 'foo',
    folder: 'many-entries',
    fields: [{ name: 'title' }],
    // TODO: folder_based_collection is an internal string, we should not
    // be depending on it here
    type: 'folder_based_collection',
  };
  const collectionFilesConfig = {
    name: 'foo',
    files: [
      {
        label: 'foo',
        name: 'foo',
        file: 'content/test1.md',
        fields: [{ name: 'title' }],
      },
      {
        label: 'bar',
        name: 'bar',
        file: 'content/test2.md',
        fields: [{ name: 'title' }],
      },
    ],
    type: 'file_based_collection',
  };
  const mockCredentials = { token: 'MOCK_TOKEN' };
  const expectedRepo = encodeURIComponent(repo);
  const expectedRepoUrl = `/projects/${expectedRepo}`;

  function resolveBackend(config = {}) {
    authStore = new LocalStorageAuthStore();
    return new Backend(
      {
        init: (...args) => new Gitlab(...args),
      },
      {
        backendName: 'gitlab',
        config,
        authStore,
      },
    );
  }

  function mockApi(backend) {
    return nock(backend.implementation.apiRoot);
  }

  function interceptAuth(backend, { userResponse, projectResponse } = {}) {
    const api = mockApi(backend);
    api
      .get('/user')
      .query(true)
      .reply(200, userResponse || resp.user.success);

    api
      // The `authenticate` method of the API class from netlify-cms-backend-gitlab
      // calls the same endpoint twice for gettng a single project.
      // First time through `this.api.hasWriteAccess()
      // Second time through the method `getDefaultBranchName` from lib-util
      // As a result, we need to repeat the same response twice.
      // Otherwise, we'll get an error: "No match for request to
      // https://gitlab.com/api/v4"

      .get(expectedRepoUrl)
      .times(2)
      .query(true)
      .reply(200, projectResponse || resp.project.success);
  }

  function interceptBranch(backend, { branch = 'master' } = {}) {
    const api = mockApi(backend);
    api
      .get(`${expectedRepoUrl}/repository/branches/${encodeURIComponent(branch)}`)
      .query(true)
      .reply(200, resp.branch.success);
  }

  function parseQuery(uri) {
    const query = uri.split('?')[1];
    if (!query) {
      return {};
    }
    return query.split('&').reduce((acc, q) => {
      const [key, value] = q.split('=');
      acc[key] = value;
      return acc;
    }, {});
  }

  function createHeaders(backend, { basePath, path, page, perPage, pageCount, totalCount }) {
    const pageNum = parseInt(page, 10);
    const pageCountNum = parseInt(pageCount, 10);
    const url = `${backend.implementation.apiRoot}${basePath}`;

    function link(linkPage) {
      return `<${url}?id=${expectedRepo}&page=${linkPage}&path=${path}&per_page=${perPage}&recursive=false>`;
    }

    const linkHeader = oneLine`
      ${link(1)}; rel="first",
      ${link(pageCount)}; rel="last",
      ${pageNum === 1 ? '' : `${link(pageNum - 1)}; rel="prev",`}
      ${pageNum === pageCountNum ? '' : `${link(pageNum + 1)}; rel="next",`}
    `.slice(0, -1);

    return {
      'X-Page': page,
      'X-Total-Pages': pageCount,
      'X-Per-Page': perPage,
      'X-Total': totalCount,
      Link: linkHeader,
    };
  }

  function interceptCollection(
    backend,
    collection,
    { verb = 'get', repeat = 1, page: expectedPage } = {},
  ) {
    const api = mockApi(backend);
    const url = `${expectedRepoUrl}/repository/tree`;
    const { folder } = collection;
    const tree = mockRepo.tree[folder];
    api[verb](url)
      .query(({ path, page }) => {
        if (path !== folder) {
          return false;
        }
        if (expectedPage && page && parseInt(page, 10) !== parseInt(expectedPage, 10)) {
          return false;
        }
        return true;
      })
      .times(repeat)
      .reply(uri => {
        const { page = 1, per_page = 20 } = parseQuery(uri);
        const pageCount = tree.length <= per_page ? 1 : Math.round(tree.length / per_page);
        const pageLastIndex = page * per_page;
        const pageFirstIndex = pageLastIndex - per_page;
        const resp = tree.slice(pageFirstIndex, pageLastIndex);
        return [
          200,
          verb === 'head' ? null : resp,
          createHeaders(backend, {
            basePath: url,
            path: folder,
            page,
            perPage: per_page,
            pageCount,
            totalCount: tree.length,
          }),
        ];
      });
  }

  function interceptFiles(backend, path) {
    const api = mockApi(backend);
    const url = `${expectedRepoUrl}/repository/files/${encodeURIComponent(path)}/raw`;
    api.get(url).query(true).reply(200, mockRepo.files[path]);

    api
      .get(`${expectedRepoUrl}/repository/commits`)
      .query(({ path }) => path === path)
      .reply(200, [
        {
          author_name: 'author_name',
          author_email: 'author_email',
          authored_date: 'authored_date',
        },
      ]);
  }

  function sharedSetup() {
    beforeEach(async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);
      interceptCollection(backend, collectionManyEntriesConfig, { verb: 'head' });
      interceptCollection(backend, collectionContentConfig, { verb: 'head' });
    });
  }

  it('throws if configuration does not include repo', () => {
    expect(() => resolveBackend({ backend: {} })).toThrowErrorMatchingInlineSnapshot(
      `"The GitLab backend needs a \\"repo\\" in the backend configuration."`,
    );
  });

  describe('authComponent', () => {
    it('returns authentication page component', () => {
      backend = resolveBackend(defaultConfig);
      expect(backend.authComponent()).toEqual(AuthenticationPage);
    });
  });

  describe('authenticate', () => {
    it('throws if user does not have access to project', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend, { projectResponse: resp.project.readOnly });
      await expect(
        backend.authenticate(mockCredentials),
      ).rejects.toThrowErrorMatchingInlineSnapshot(
        `"Your GitLab user account does not have access to this repo."`,
      );
    });

    it('stores and returns user object on success', async () => {
      const backendName = defaultConfig.backend.name;
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      const user = await backend.authenticate(mockCredentials);
      expect(authStore.retrieve()).toEqual(user);
      expect(user).toEqual({ ...resp.user.success, ...mockCredentials, backendName });
    });

    it('uses the default branch of the project when no branch is configured', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);

      expect(backend.implementation.branch).toBe('main');
      expect(backend.implementation.api.branch).toBe('main');

      const path = 'content/test1.md';
      const api = mockApi(backend);
      api
        .get(`${expectedRepoUrl}/repository/files/${encodeURIComponent(path)}/raw`)
        .query(({ ref }) => ref === 'main')
        .reply(200, mockRepo.files[path]);

      await expect(backend.implementation.api.readFile(path, null)).resolves.toBe(
        mockRepo.files[path],
      );
      expect(api.isDone()).toBe(true);
    });
  });

  describe('currentUser', () => {
    it('returns null if no user', async () => {
      backend = resolveBackend(defaultConfig);
      const user = await backend.currentUser();
      expect(user).toEqual(null);
    });

    it('returns the stored user if exists', async () => {
      const backendName = defaultConfig.backend.name;
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);
      const user = await backend.currentUser();
      expect(user).toEqual({ ...resp.user.success, ...mockCredentials, backendName });
    });
  });

  describe('getToken', () => {
    it('returns the token for the current user', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);
      const token = await backend.getToken();
      expect(token).toEqual(mockCredentials.token);
    });
  });

  describe('token refresh', () => {
    const pkceConfig = {
      backend: {
        name: 'gitlab',
        repo,
        auth_type: 'pkce',
        app_id: 'app-id',
      },
    };
    const pkceCredentials = { token: 'EXPIRED_TOKEN', refresh_token: 'REFRESH_TOKEN' };
    const expiredTokenResponse = {
      error: 'invalid_token',
      error_description: 'Token is expired. You can either do re-authorization or token refresh.',
    };
    const unauthorizedTokenResponse = { message: '401 Unauthorized' };
    const restInvalidTokenResponses = [
      ['OAuth invalid_token', expiredTokenResponse],
      ['GitLab REST 401', unauthorizedTokenResponse],
    ];

    it('stores the refresh token on login', async () => {
      backend = resolveBackend(pkceConfig);
      interceptAuth(backend);
      await backend.authenticate(pkceCredentials);
      expect(authStore.retrieve()).toEqual(expect.objectContaining(pkceCredentials));
    });

    it('shares an in-flight refresh and permits a later refresh with the rotated token', async () => {
      backend = resolveBackend(pkceConfig);
      interceptAuth(backend);
      await backend.authenticate(pkceCredentials);

      let resolveRefresh;
      const refresh = jest
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise(resolve => {
              resolveRefresh = resolve;
            }),
        )
        .mockResolvedValue({ token: 'NEXT_TOKEN', refresh_token: 'NEXT_REFRESH_TOKEN' });
      backend.implementation.authenticator = { refresh };

      const firstRefresh = backend.implementation.getRefreshedAccessToken();
      const concurrentRefresh = backend.implementation.getRefreshedAccessToken();
      const pendingToken = backend.implementation.getToken();

      expect(concurrentRefresh).toBe(firstRefresh);
      expect(pendingToken).toBe(firstRefresh);
      expect(refresh).toHaveBeenCalledTimes(1);

      resolveRefresh({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' });
      await expect(Promise.all([firstRefresh, concurrentRefresh, pendingToken])).resolves.toEqual([
        'NEW_TOKEN',
        'NEW_TOKEN',
        'NEW_TOKEN',
      ]);
      expect(backend.implementation.api.token).toBe('NEW_TOKEN');
      expect(authStore.retrieve()).toEqual(
        expect.objectContaining({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      );

      await expect(backend.implementation.getRefreshedAccessToken()).resolves.toBe('NEXT_TOKEN');
      expect(refresh).toHaveBeenCalledTimes(2);
      expect(refresh).toHaveBeenLastCalledWith({ refresh_token: 'NEW_REFRESH_TOKEN' });
    });

    it('recovers a later API request after the token endpoint temporarily fails', async () => {
      backend = resolveBackend(pkceConfig);
      interceptAuth(backend);
      await backend.authenticate(pkceCredentials);

      const api = mockApi(backend);
      api
        .get('/user')
        .twice()
        .matchHeader('authorization', 'Bearer EXPIRED_TOKEN')
        .reply(401, unauthorizedTokenResponse);
      api
        .get('/user')
        .matchHeader('authorization', 'Bearer NEW_TOKEN')
        .reply(200, resp.user.success);

      const tokenRequest = {
        client_id: 'app-id',
        grant_type: 'refresh_token',
        redirect_uri: document.location.origin + document.location.pathname,
        refresh_token: 'REFRESH_TOKEN',
      };
      const tokenApi = nock('https://gitlab.com')
        .post('/oauth/token', tokenRequest)
        .reply(503, { error: 'temporarily_unavailable' })
        .post('/oauth/token', tokenRequest)
        .reply(200, { access_token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' });
      const req = { url: `${backend.implementation.apiRoot}/user` };

      await expect(backend.implementation.apiRequestFunction(req)).rejects.toThrow(
        'temporarily_unavailable',
      );
      expect(authStore.retrieve()).toEqual(expect.objectContaining(pkceCredentials));

      const response = await backend.implementation.apiRequestFunction(req);
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual(resp.user.success);
      expect(api.isDone()).toBe(true);
      expect(tokenApi.isDone()).toBe(true);
      expect(await backend.getToken()).toBe('NEW_TOKEN');
      expect(authStore.retrieve()).toEqual(
        expect.objectContaining({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      );
    });

    it('fails at once, without retrying, when the token endpoint rejects the refresh token', async () => {
      backend = resolveBackend(pkceConfig);
      interceptAuth(backend);
      await backend.authenticate(pkceCredentials);

      const api = mockApi(backend);
      api
        .get('/user')
        .matchHeader('authorization', 'Bearer EXPIRED_TOKEN')
        .reply(401, unauthorizedTokenResponse);
      const tokenApi = nock('https://gitlab.com')
        .post('/oauth/token')
        .reply(400, { error: 'invalid_grant', error_description: 'The refresh token is invalid' });
      const instance = {
        buildRequest: req => req,
        requestFunction: backend.implementation.apiRequestFunction,
      };

      await expect(
        requestWithBackoff(instance, { url: `${backend.implementation.apiRoot}/user` }),
      ).rejects.toMatchObject({
        name: 'ACCESS_TOKEN_ERROR',
        permanent: true,
        message: 'Failed to refresh access token: The refresh token is invalid',
      });
      expect(api.isDone()).toBe(true);
      expect(tokenApi.isDone()).toBe(true);
      expect(instance.rateLimiter).toBeUndefined();
      expect(authStore.retrieve()).toEqual(expect.objectContaining(pkceCredentials));
    });

    it.each(restInvalidTokenResponses)(
      'refreshes the access token and retries the request on %s response',
      async (_responseType, invalidTokenResponse) => {
        backend = resolveBackend(pkceConfig);
        interceptAuth(backend);
        await backend.authenticate(pkceCredentials);

        backend.implementation.authenticator = {
          refresh: jest
            .fn()
            .mockResolvedValue({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
        };

        const api = mockApi(backend);
        api
          .get('/user')
          .matchHeader('authorization', 'Bearer EXPIRED_TOKEN')
          .query(true)
          .reply(401, invalidTokenResponse);
        api
          .get('/user')
          .matchHeader('authorization', 'Bearer NEW_TOKEN')
          .query(true)
          .reply(200, resp.user.success);

        const user = await backend.implementation.api.user();

        expect(user).toEqual(resp.user.success);
        expect(backend.implementation.authenticator.refresh).toHaveBeenCalledWith({
          refresh_token: 'REFRESH_TOKEN',
        });
        expect(await backend.getToken()).toEqual('NEW_TOKEN');
        expect(authStore.retrieve()).toEqual(
          expect.objectContaining({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
        );
      },
    );

    it('refreshes the access token and retries a GraphQL request on 401', async () => {
      backend = resolveBackend({
        backend: {
          ...pkceConfig.backend,
          use_graphql: true,
        },
      });
      interceptAuth(backend);
      await backend.authenticate(pkceCredentials);

      backend.implementation.authenticator = {
        refresh: jest
          .fn()
          .mockResolvedValue({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      };

      const graphQLApi = nock('https://gitlab.com');
      graphQLApi
        .post('/api/graphql')
        .matchHeader('authorization', 'Bearer EXPIRED_TOKEN')
        .reply(401, { errors: [{ message: 'Invalid token' }] });
      graphQLApi
        .post('/api/graphql')
        .matchHeader('authorization', 'Bearer NEW_TOKEN')
        .reply(200, {
          data: {
            project: {
              repository: {
                tree: {
                  blobs: {
                    nodes: [],
                    pageInfo: { endCursor: null, hasNextPage: false },
                  },
                },
              },
            },
          },
        });

      await expect(backend.implementation.api.listAllFiles('content', false)).resolves.toEqual([]);

      expect(backend.implementation.authenticator.refresh).toHaveBeenCalledWith({
        refresh_token: 'REFRESH_TOKEN',
      });
      expect(await backend.getToken()).toEqual('NEW_TOKEN');
      expect(authStore.retrieve()).toEqual(
        expect.objectContaining({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      );
    });

    it('returns and persists the refreshed credentials when the token is refreshed during login', async () => {
      backend = resolveBackend(pkceConfig);

      backend.implementation.authenticator = {
        refresh: jest
          .fn()
          .mockResolvedValue({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      };

      const api = mockApi(backend);
      api
        .get('/user')
        .matchHeader('authorization', 'Bearer EXPIRED_TOKEN')
        .query(true)
        .reply(401, unauthorizedTokenResponse);
      api
        .get('/user')
        .matchHeader('authorization', 'Bearer NEW_TOKEN')
        .query(true)
        .reply(200, resp.user.success);
      api.get(expectedRepoUrl).times(2).query(true).reply(200, resp.project.success);

      const user = await backend.authenticate(pkceCredentials);

      expect(backend.implementation.authenticator.refresh).toHaveBeenCalledWith({
        refresh_token: 'REFRESH_TOKEN',
      });
      expect(user).toEqual(
        expect.objectContaining({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      );
      expect(authStore.retrieve()).toEqual(
        expect.objectContaining({ token: 'NEW_TOKEN', refresh_token: 'NEW_REFRESH_TOKEN' }),
      );
    });

    it('does not try to refresh when not using pkce auth', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);

      const api = mockApi(backend);
      api.get('/user').query(true).reply(401, expiredTokenResponse);

      await expect(backend.implementation.api.user()).rejects.toThrow(
        "Can't refresh access token when using implicit auth",
      );
    });
  });

  describe('logout', () => {
    it('sets token to null', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);
      await backend.logout();
      const token = await backend.getToken();
      expect(token).toEqual(null);
    });

    it('stops the notes polling manager', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);

      const manager = backend.implementation.pollingManager;
      const destroy = jest.spyOn(manager, 'destroy');

      await backend.logout();

      expect(destroy).toHaveBeenCalledTimes(1);
      expect(backend.implementation.pollingManager).toBeUndefined();
    });
  });

  describe('notes polling manager', () => {
    it('is replaced, not leaked, when the user authenticates again', async () => {
      backend = resolveBackend(defaultConfig);
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);

      const first = backend.implementation.pollingManager;
      const destroy = jest.spyOn(first, 'destroy');

      interceptAuth(backend);
      await backend.authenticate(mockCredentials);

      expect(destroy).toHaveBeenCalledTimes(1);
      expect(backend.implementation.pollingManager).not.toBe(first);

      backend.implementation.pollingManager.destroy();
    });
  });

  describe('getEntry', () => {
    sharedSetup();

    it('returns an entry from folder collection', async () => {
      const entryTree = mockRepo.tree[collectionContentConfig.folder][0];
      const slug = entryTree.path.split('/').pop().replace('.md', '');

      interceptFiles(backend, entryTree.path);
      interceptCollection(backend, collectionContentConfig);

      const entry = await backend.getEntry(
        {
          config: {},
          integrations: fromJS([]),
          entryDraft: fromJS({}),
          mediaLibrary: fromJS({}),
        },
        fromJS(collectionContentConfig),
        slug,
      );

      expect(entry).toEqual(expect.objectContaining({ path: entryTree.path }));
    });
  });

  describe('media files', () => {
    it('requests GitLab LFS content for media display files', async () => {
      backend = resolveBackend(defaultConfig);
      const blob = new Blob(['image content']);
      const readFile = jest.fn().mockResolvedValue(blob);
      backend.implementation.api = { readFile };
      global.URL.createObjectURL = jest.fn().mockReturnValue('blob:http://localhost/image');

      await expect(
        backend.implementation.getMediaDisplayURL({
          id: 'image-sha',
          path: 'static/uploads/image.png',
        }),
      ).resolves.toBe('blob:http://localhost/image');

      expect(readFile).toHaveBeenCalledWith('static/uploads/image.png', 'image-sha', {
        parseText: false,
        lfs: true,
      });
    });

    it('requests GitLab LFS content when downloading media files', async () => {
      backend = resolveBackend(defaultConfig);
      const blob = new Blob(['image content']);
      const readFile = jest.fn().mockResolvedValue(blob);
      backend.implementation.api = { readFile };
      global.URL.createObjectURL = jest.fn().mockReturnValue('blob:http://localhost/image');

      await expect(
        backend.implementation.getMediaFile('static/uploads/image.png'),
      ).resolves.toEqual(
        expect.objectContaining({
          displayURL: 'blob:http://localhost/image',
          path: 'static/uploads/image.png',
          name: 'image.png',
        }),
      );

      expect(readFile).toHaveBeenCalledWith('static/uploads/image.png', null, {
        parseText: false,
        lfs: true,
      });
    });

    it('requests GitLab LFS content when loading unpublished entry media files', async () => {
      backend = resolveBackend(defaultConfig);
      const blob = new Blob(['image content']);
      const readFile = jest.fn().mockResolvedValue(blob);
      backend.implementation.api = { readFile };
      global.URL.createObjectURL = jest.fn().mockReturnValue('blob:http://localhost/image');

      await expect(
        backend.implementation.loadMediaFile('cms/posts/example', {
          path: 'static/uploads/image.png',
        }),
      ).resolves.toEqual(
        expect.objectContaining({
          displayURL: 'blob:http://localhost/image',
          path: 'static/uploads/image.png',
          name: 'image.png',
        }),
      );

      expect(readFile).toHaveBeenCalledWith('static/uploads/image.png', null, {
        branch: 'cms/posts/example',
        parseText: false,
        lfs: true,
      });
    });
  });

  describe('listEntries', () => {
    sharedSetup();

    it('returns entries from folder collection', async () => {
      const tree = mockRepo.tree[collectionContentConfig.folder];
      tree.forEach(file => interceptFiles(backend, file.path));

      interceptCollection(backend, collectionContentConfig);
      const entries = await backend.listEntries(fromJS(collectionContentConfig));

      expect(entries).toEqual({
        cursor: expect.any(Cursor),
        pagination: 1,
        entries: expect.arrayContaining(
          tree.map(file => expect.objectContaining({ path: file.path })),
        ),
      });
      expect(entries.entries).toHaveLength(2);
    });

    it('returns all entries from folder collection', async () => {
      const tree = mockRepo.tree[collectionManyEntriesConfig.folder];
      // No branch is configured, so requests use the project's default branch
      interceptBranch(backend, { branch: 'main' });
      tree.forEach(file => interceptFiles(backend, file.path));

      interceptCollection(backend, collectionManyEntriesConfig, { repeat: 5 });
      const entries = await backend.listAllEntries(fromJS(collectionManyEntriesConfig));

      expect(entries).toEqual(
        expect.arrayContaining(tree.map(file => expect.objectContaining({ path: file.path }))),
      );
      expect(entries).toHaveLength(500);
    }, 7000);

    it('returns entries from file collection', async () => {
      const { files } = collectionFilesConfig;
      files.forEach(file => interceptFiles(backend, file.file));
      const entries = await backend.listEntries(fromJS(collectionFilesConfig));

      expect(entries).toEqual({
        cursor: expect.any(Cursor),
        entries: expect.arrayContaining(
          files.map(file => expect.objectContaining({ path: file.file })),
        ),
      });
      expect(entries.entries).toHaveLength(2);
    });

    it('returns first page from paginated folder collection tree', async () => {
      const tree = mockRepo.tree[collectionManyEntriesConfig.folder];
      const pageTree = tree.slice(0, 20);
      pageTree.forEach(file => interceptFiles(backend, file.path));
      interceptCollection(backend, collectionManyEntriesConfig, { page: 1 });
      const entries = await backend.listEntries(fromJS(collectionManyEntriesConfig));

      expect(entries.entries).toEqual(
        expect.arrayContaining(pageTree.map(file => expect.objectContaining({ path: file.path }))),
      );
      expect(entries.entries).toHaveLength(20);
    });
  });

  describe('collections with use_graphql', () => {
    beforeEach(async () => {
      await localForage.clear();
      backend = resolveBackend({ backend: { ...defaultConfig.backend, use_graphql: true } });
      interceptAuth(backend);
      await backend.authenticate(mockCredentials);
    });

    function pageResponse(files) {
      const nodes = files.map(({ path, id }) => ({ path, oid: id, rawBlob: mockRepo.files[path] }));
      const repository = { blobs: { nodes: nodes.reverse() } };
      files.forEach(({ name }, index) => {
        repository[`tree${index}`] = {
          lastCommit: { authorName: name, authoredDate: '2026-01-02T03:04:05+01:00' },
        };
      });
      return { data: { project: { repository } } };
    }

    it('batches the first and next pages and reuses cached entries on the way back', async () => {
      const collection = collectionManyEntriesConfig;
      const tree = mockRepo.tree[collection.folder];
      const batches = [];
      interceptCollection(backend, collection, { repeat: 3 });
      nock('https://gitlab.com')
        .post('/api/graphql')
        .times(6)
        .reply((uri, { variables: { repo, branch, ...paths } }) => {
          const files = Object.values(paths).map(path => tree.find(file => file.path === path));
          batches.push({ repo, branch, size: files.length });
          return [200, pageResponse(files)];
        });

      const first = await backend.listEntries(fromJS(collection));
      const second = await backend.traverseCursor(first.cursor, 'next');
      const back = await backend.traverseCursor(second.cursor, 'prev');

      expect([...first.entries, ...second.entries]).toEqual(
        tree.slice(0, 40).map(({ path, name }) =>
          expect.objectContaining({
            path,
            raw: mockRepo.files[path],
            author: name,
            updatedOn: '2026-01-02T03:04:05.000+01:00',
          }),
        ),
      );
      expect(back.entries).toEqual(first.entries);
      expect(batches).toHaveLength(6);
      expect(
        batches.every(batch => batch.repo === repo && batch.branch === 'main' && batch.size <= 8),
      ).toBe(true);
    });

    it('only requests the changed file when a page is reopened', async () => {
      const collection = fromJS(collectionContentConfig);
      const files = mockRepo.tree[collectionContentConfig.folder];
      interceptCollection(backend, collectionContentConfig);
      nock('https://gitlab.com').post('/api/graphql').reply(200, pageResponse(files));
      const first = await backend.listEntries(collection);

      const edited = { ...files[0], id: 'new-blob-id' };
      mockApi(backend)
        .get(`${expectedRepoUrl}/repository/tree`)
        .query(true)
        .reply(200, [edited, files[1]]);
      const response = pageResponse([edited]);
      const editedContent = mockRepo.files[edited.path].replace('# test', '# edited');
      response.data.project.repository.blobs.nodes[0].rawBlob = editedContent;
      const read = jest.fn(() => [200, response]);
      nock('https://gitlab.com').post('/api/graphql').reply(read);

      const reopened = await backend.listEntries(collection);
      expect(read.mock.calls[0][1].variables).toEqual({ repo, branch: 'main', path0: edited.path });
      expect(reopened.entries[0].raw).toBe(editedContent);
      expect(reopened.entries[1]).toEqual(first.entries[1]);
    });

    it('keeps the last commit per path even when files share a blob or revert an edit', async () => {
      const { implementation } = backend;
      const [first, second] = mockRepo.tree.content;
      const copy = { ...second, id: first.id };
      const initial = pageResponse([first, copy]);
      initial.data.project.repository.blobs.nodes.forEach(node => {
        node.rawBlob = mockRepo.files[first.path];
      });
      const edited = { ...first, id: 'edited' };
      const changed = pageResponse([edited]);
      changed.data.project.repository.blobs.nodes[0].rawBlob = 'Edited';
      const reverted = pageResponse([first]);
      reverted.data.project.repository.tree0.lastCommit = {
        authorName: 'Sam',
        authoredDate: '2026-02-04T11:00:00Z',
      };
      const gitlab = nock('https://gitlab.com');
      gitlab.post('/api/graphql').reply(200, initial);
      gitlab.post('/api/graphql').reply(200, changed);
      gitlab.post('/api/graphql').reply(200, reverted);

      const original = await implementation.entriesByFiles([first, copy]);
      expect(await implementation.entriesByFiles([first, copy])).toEqual(original);
      await implementation.entriesByFiles([edited]);
      const entries = await implementation.entriesByFiles([first, copy]);
      expect(entries[0].data).toEqual(original[0].data);
      expect(entries[0].file).toMatchObject({
        author: 'Sam',
        updatedOn: '2026-02-04T11:00:00.000Z',
      });
      expect(entries[1]).toEqual(original[1]);
      expect(gitlab.isDone()).toBe(true);
    });

    it('keeps quoted search paths paired with their blobs when a commit is missing', async () => {
      const { api } = backend.implementation;
      const [first, second] = mockRepo.tree.content;
      const quoted = { ...second, path: 'content/a "quote" and a \\ slash.md' };
      const response = pageResponse([first, quoted]);
      const { repository } = response.data.project;
      repository.tree0.lastCommit = null;
      repository.tree1.lastCommit.author = { name: 'Profile name' };
      repository.blobs.nodes[0].rawBlob = 'Original';
      interceptFiles(backend, first.path);
      const read = jest.fn(() => [200, response]);
      nock('https://gitlab.com').post('/api/graphql').reply(read);

      const entries = await api.readFilesGraphQL([first, quoted]);
      expect(read.mock.calls[0][1].variables.path1).toBe(quoted.path);
      expect(entries.map(({ file, data }) => [file.path, file.author, data])).toEqual([
        [first.path, 'author_name', mockRepo.files[first.path]],
        [quoted.path, 'Profile name', 'Original'],
      ]);
    });

    it('reads the new blob on a second search for the same paths', async () => {
      const { api } = backend.implementation;
      const [file] = mockRepo.tree.content;
      const edited = { ...file, id: 'edited' };
      const collection = fromJS(collectionContentConfig);
      api.listAllFiles = jest.fn().mockResolvedValue([file]);
      api.getDefaultBranch = jest
        .fn()
        .mockResolvedValueOnce({ name: 'main', commit: { id: 'before' } })
        .mockResolvedValueOnce({ name: 'main', commit: { id: 'after' } });
      api.isShaExistsInBranch = jest.fn().mockResolvedValue(true);
      api.getDifferences = jest
        .fn()
        .mockResolvedValue([{ newPath: file.path, oldPath: file.path, status: 'modified' }]);
      api.getFileId = jest.fn().mockResolvedValue(edited.id);
      const changed = pageResponse([edited]);
      const editedContent = mockRepo.files[file.path].replace('title: test', 'title: edited');
      changed.data.project.repository.blobs.nodes[0].rawBlob = editedContent;
      nock('https://gitlab.com')
        .post('/api/graphql')
        .reply(200, pageResponse([file]));
      nock('https://gitlab.com').post('/api/graphql').reply(200, changed);

      const [before] = await backend.listAllEntries(collection);
      const [after] = await backend.listAllEntries(collection);
      expect(before.raw).toBe(mockRepo.files[file.path]);
      expect(after.raw).toBe(editedContent);
    });

    it('uses REST for just the entry missing from a partial response', async () => {
      const collection = collectionContentConfig;
      const [first, second] = mockRepo.tree[collection.folder];
      const response = pageResponse([first, second]);
      response.data.project.repository.blobs.nodes =
        response.data.project.repository.blobs.nodes.filter(node => node.path !== first.path);
      interceptCollection(backend, collection);
      interceptFiles(backend, first.path);
      nock('https://gitlab.com').post('/api/graphql').reply(200, response);

      const { entries } = await backend.listEntries(fromJS(collection));

      expect(entries).toEqual([
        expect.objectContaining({
          path: first.path,
          raw: mockRepo.files[first.path],
          author: 'author_name',
        }),
        expect.objectContaining({
          path: second.path,
          raw: mockRepo.files[second.path],
          author: second.name,
        }),
      ]);
    });

    it('retries just the rate-limited batches', async () => {
      const files = manyEntries.tree.slice(0, 17);
      const attempts = [0, 0, 0];
      backend.implementation.api.rateLimiter = Promise.resolve();
      nock('https://gitlab.com')
        .post('/api/graphql')
        .times(5)
        .reply((uri, { variables: { path0 } }) => {
          const start = files.findIndex(file => file.path === path0);
          const attempt = ++attempts[start / 8];
          if (start !== 0 && attempt === 1) return [429, { message: 'Too many requests' }];
          return [200, pageResponse(files.slice(start, start + 8))];
        });

      const entries = await backend.implementation.entriesByFiles(files);

      expect(entries.map(entry => entry.data)).toEqual(
        files.map(file => mockRepo.files[file.path]),
      );
      expect(attempts).toEqual([1, 2, 2]);
    });

    it('loads the page over REST when the GraphQL endpoint is unreachable', async () => {
      const files = mockRepo.tree.content;
      interceptCollection(backend, collectionContentConfig);
      files.forEach(file => interceptFiles(backend, file.path));
      nock('https://gitlab.com').post('/api/graphql').replyWithError('Failed to fetch');

      const { entries } = await backend.listEntries(fromJS(collectionContentConfig));

      expect(entries.map(entry => entry.raw)).toEqual(files.map(file => mockRepo.files[file.path]));
    });

    it.each([401, 403, 429])('does not fan out over REST after HTTP %i', async status => {
      const { implementation } = backend;
      implementation.api.rateLimiter = Promise.resolve();
      const requests = nock('https://gitlab.com')
        .post('/api/graphql')
        .times(status === 429 ? 6 : 1)
        .reply(status, { message: 'Denied' });
      await expect(implementation.entriesByFiles(mockRepo.tree.content)).rejects.toMatchObject({
        networkError: { statusCode: status },
      });
      expect(requests.isDone()).toBe(true);
    });

    it('does not mistake a rejected token refresh for an unreachable endpoint', async () => {
      nock('https://gitlab.com')
        .post('/api/graphql')
        .reply(401, { errors: [{ message: 'Invalid token' }] });
      await expect(
        backend.implementation.entriesByFiles(mockRepo.tree.content),
      ).rejects.toMatchObject({
        networkError: { permanent: true },
      });
    });

    it.each([
      {
        message: "Field 'storedExternally' doesn't exist on type 'RepositoryBlob'",
        extensions: { code: 'undefinedField' },
      },
      { message: 'Query has complexity of 280, which exceeds max complexity of 250' },
    ])('warns once and skips unsupported batches on later pages: $message', async error => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const { implementation } = backend;
      const query = jest.spyOn(implementation.api.graphQLClient, 'query');
      nock('https://gitlab.com')
        .post('/api/graphql')
        .reply(200, { errors: [error], data: null });
      try {
        for (const file of mockRepo.tree.content) {
          interceptFiles(backend, file.path);
          const [entry] = await implementation.entriesByFiles([file]);
          expect(entry.data).toBe(mockRepo.files[file.path]);
        }
        expect(query).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('GitLab'), [error.message]);
      } finally {
        warn.mockRestore();
        query.mockRestore();
      }
    });
  });

  describe('traverseCursor', () => {
    sharedSetup();

    it('returns complete last page of paginated tree', async () => {
      const tree = mockRepo.tree[collectionManyEntriesConfig.folder];
      tree.slice(0, 20).forEach(file => interceptFiles(backend, file.path));
      interceptCollection(backend, collectionManyEntriesConfig, { page: 1 });
      const entries = await backend.listEntries(fromJS(collectionManyEntriesConfig));

      const nextPageTree = tree.slice(20, 40);
      nextPageTree.forEach(file => interceptFiles(backend, file.path));
      interceptCollection(backend, collectionManyEntriesConfig, { page: 2 });
      const nextPage = await backend.traverseCursor(entries.cursor, 'next');

      expect(nextPage.entries).toEqual(
        expect.arrayContaining(
          nextPageTree.map(file => expect.objectContaining({ path: file.path })),
        ),
      );
      expect(nextPage.entries).toHaveLength(20);

      const lastPageTree = tree.slice(-20);
      lastPageTree.forEach(file => interceptFiles(backend, file.path));
      interceptCollection(backend, collectionManyEntriesConfig, { page: 25 });
      const lastPage = await backend.traverseCursor(nextPage.cursor, 'last');
      expect(lastPage.entries).toEqual(
        expect.arrayContaining(
          lastPageTree.map(file => expect.objectContaining({ path: file.path })),
        ),
      );
      expect(lastPage.entries).toHaveLength(20);
    });
  });

  describe('filterFile', () => {
    it('should return true for nested file with matching depth', () => {
      backend = resolveBackend(defaultConfig);

      expect(
        backend.implementation.filterFile(
          'content/posts',
          { name: 'index.md', path: 'content/posts/dir1/dir2/index.md' },
          'md',
          3,
        ),
      ).toBe(true);
    });

    it('should return false for nested file with non matching depth', () => {
      backend = resolveBackend(defaultConfig);

      expect(
        backend.implementation.filterFile(
          'content/posts',
          { name: 'index.md', path: 'content/posts/dir1/dir2/index.md' },
          'md',
          2,
        ),
      ).toBe(false);
    });
  });

  afterEach(() => {
    nock.cleanAll();
    authStore.logout();
    backend = null;
    expect(authStore.retrieve()).toEqual(null);
  });
});
