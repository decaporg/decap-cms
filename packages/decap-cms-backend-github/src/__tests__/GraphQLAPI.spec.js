import API from '../API';
import GraphQLAPI from '../GraphQLAPI';

global.fetch = jest.fn().mockRejectedValue(new Error('should not call fetch inside tests'));

describe('github GraphQL API', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('editorialWorkflowGit', () => {
    it('should should flatten nested tree into a list of files', () => {
      const api = new GraphQLAPI({ branch: 'gh-pages', repo: 'owner/my-repo' });
      const entries = [
        {
          name: 'post-1.md',
          sha: 'sha-1',
          type: 'blob',
          blob: { size: 1 },
        },
        {
          name: 'post-2.md',
          sha: 'sha-2',
          type: 'blob',
          blob: { size: 2 },
        },
        {
          name: '2019',
          sha: 'dir-sha',
          type: 'tree',
          object: {
            entries: [
              {
                name: 'nested-post.md',
                sha: 'nested-post-sha',
                type: 'blob',
                blob: { size: 3 },
              },
            ],
          },
        },
      ];
      const path = 'posts';

      expect(api.getAllFiles(entries, path)).toEqual([
        {
          name: 'post-1.md',
          id: 'sha-1',
          type: 'blob',
          size: 1,
          path: 'posts/post-1.md',
        },
        {
          name: 'post-2.md',
          id: 'sha-2',
          type: 'blob',
          size: 2,
          path: 'posts/post-2.md',
        },
        {
          name: 'nested-post.md',
          id: 'nested-post-sha',
          type: 'blob',
          size: 3,
          path: 'posts/2019/nested-post.md',
        },
      ]);
    });
  });

  describe('listFiles', () => {
    it('should list files with a GraphQL query', async () => {
      const api = new GraphQLAPI({ branch: 'gh-pages', repo: 'owner/my-repo' });
      api.query = jest.fn().mockResolvedValue({
        data: {
          repository: {
            object: {
              entries: [{ name: 'post.md', sha: 'sha-1', type: 'blob', blob: { size: 1 } }],
            },
          },
        },
      });
      api.request = jest.fn();

      await expect(api.listFiles('posts', { depth: 11 })).resolves.toEqual([
        { name: 'post.md', type: 'blob', id: 'sha-1', path: 'posts/post.md', size: 1 },
      ]);
      expect(api.query).toHaveBeenCalledTimes(1);
      expect(api.request).not.toHaveBeenCalled();
    });

    it('should use the REST API when the depth is too large for a GraphQL query', async () => {
      const api = new GraphQLAPI({ branch: 'gh-pages', repo: 'owner/my-repo' });
      api.query = jest.fn();
      api.request = jest.fn().mockResolvedValue({
        tree: [{ path: 'a/b/post.md', type: 'blob', sha: 'sha-1', size: 1 }],
      });

      await expect(api.listFiles('posts', { depth: 100 })).resolves.toEqual([
        { name: 'post.md', type: 'blob', id: 'sha-1', path: 'posts/a/b/post.md', size: 1 },
      ]);
      expect(api.query).not.toHaveBeenCalled();
      expect(api.request).toHaveBeenCalledWith('/repos/owner/my-repo/git/trees/gh-pages:posts', {
        params: { recursive: 1 },
      });
    });
  });

  describe('getStatuses', () => {
    it("reads the statuses of the branch's latest commit over REST, not the Apollo cache", async () => {
      const api = new GraphQLAPI({ branch: 'gh-pages', repo: 'owner/my-repo' });
      const restGetBranch = jest
        .spyOn(API.prototype, 'getBranch')
        .mockResolvedValue({ commit: { sha: 'fresh-sha' } });
      // This class's own getBranch reads from the Apollo cache, which can be stale.
      api.getBranch = jest.fn().mockResolvedValue({ commit: { sha: 'cached-sha' } });
      const contexts = [{ context: 'deploy/netlify', state: 'SUCCESS', target_url: 'https://x' }];
      api.query = jest.fn().mockResolvedValue({
        data: { repository: { object: { status: { contexts } } } },
      });

      await expect(api.getStatuses('posts', 'my-post')).resolves.toEqual(contexts);

      expect(restGetBranch).toHaveBeenCalledWith('cms/posts/my-post');
      expect(api.getBranch).not.toHaveBeenCalled();
      expect(api.query).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { owner: 'owner', name: 'my-repo', sha: 'fresh-sha' },
        }),
      );
      restGetBranch.mockRestore();
    });
  });
});
