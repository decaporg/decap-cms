import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DevServerRequest, DevServerResponse } from '@/dev-server/app';
import type { ValidationResult } from '@/dev-server/middlewares/validation';

// Create mock git object
const git = {
  checkIsRepo: vi.fn(),
  silent: vi.fn(),
  branchLocal: vi.fn(),
  checkout: vi.fn(),
};
git.silent.mockReturnValue(git);

vi.mock('decap-cms-lib-util', () => ({ default: vi.fn() }));
vi.mock('simple-git', () => ({
  simpleGit: vi.fn(() => git),
}));

// Import after mocks are set up
const { validateRepo, getSchema, localGitMiddleware } = await import('.');

function assetFailure(result: ValidationResult, expectedMessage: string) {
  const { error } = result;
  expect(error).not.toBeNull();
  expect(error!.details).toHaveLength(1);
  const message = error!.details.map(({ message }) => message)[0];
  expect(message).toBe(expectedMessage);
}

const defaultParams = {
  branch: 'master',
};

describe('localGitMiddleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    git.silent.mockReturnValue(git);
  });

  describe('validateRepo', () => {
    it('should throw on non valid git repo', async () => {
      git.checkIsRepo.mockResolvedValue(false);
      await expect(validateRepo({ repoPath: '/Users/user/code/repo' })).rejects.toEqual(
        new Error('/Users/user/code/repo is not a valid git repository'),
      );
    });

    it('should not throw on valid git repo', async () => {
      git.checkIsRepo.mockResolvedValue(true);
      await expect(validateRepo({ repoPath: '/Users/user/code/repo' })).resolves.toBeUndefined();
    });
  });

  describe('getSchema', () => {
    it.each([
      [
        'getMediaFile',
        { ...defaultParams, path: '../repo-owned/secret.txt' },
        '"params.path" must resolve to a path under the configured repository, outside its .git directory',
      ],
      [
        'persistMedia',
        {
          ...defaultParams,
          asset: {
            path: '../repo-owned/write.txt',
            content: 'b3V0c2lkZS13cml0ZS1wcm9vZgo=',
            encoding: 'base64',
          },
          options: { commitMessage: 'proof-write' },
        },
        '"params.asset.path" must resolve to a path under the configured repository, outside its .git directory',
      ],
      [
        'deleteFile',
        {
          ...defaultParams,
          path: '../repo-owned/delete-me.txt',
          options: { commitMessage: 'proof-delete' },
        },
        '"params.path" must resolve to a path under the configured repository, outside its .git directory',
      ],
    ])('should reject sibling-prefix traversal for %s', (action, params, expectedMessage) => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });

      assetFailure(schema.validate({ action, params }), expectedMessage);
    });

    it('should throw on path traversal', () => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });

      assetFailure(
        schema.validate({
          action: 'getEntry',
          params: { ...defaultParams, path: '../' },
        }),
        '"params.path" must resolve to a path under the configured repository, outside its .git directory',
      );
    });

    it('should not throw on valid path', () => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });

      const { error } = schema.validate({
        action: 'getEntry',
        params: { ...defaultParams, path: 'src/content/posts/title.md' },
      });

      expect(error).toBeUndefined();
    });

    it('should throw on folder traversal', () => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });

      assetFailure(
        schema.validate({
          action: 'entriesByFolder',
          params: { ...defaultParams, folder: '../', extension: 'md', depth: 1 },
        }),
        '"params.folder" must resolve to a path under the configured repository, outside its .git directory',
      );
    });

    it('should not throw on valid folder', () => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });

      const { error } = schema.validate({
        action: 'entriesByFolder',
        params: { ...defaultParams, folder: 'src/posts', extension: 'md', depth: 1 },
      });

      expect(error).toBeUndefined();
    });

    it('should throw on media folder traversal', () => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });

      assetFailure(
        schema.validate({
          action: 'getMedia',
          params: { ...defaultParams, mediaFolder: '../' },
        }),
        '"params.mediaFolder" must resolve to a path under the configured repository, outside its .git directory',
      );
    });

    it('should not throw on valid folder', () => {
      const schema = getSchema({ repoPath: '/Users/user/documents/code/repo' });
      const { error } = schema.validate({
        action: 'getMedia',
        params: { ...defaultParams, mediaFolder: 'static/images' },
      });

      expect(error).toBeUndefined();
    });
  });

  describe('localGitMiddleware', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const res: DevServerResponse = { status } as unknown as DevServerResponse;

    const repoPath = '.';

    it("should return error when default branch doesn't exist", async () => {
      git.branchLocal.mockResolvedValue({ all: ['master'] });

      const req = {
        body: {
          action: 'getMedia',
          params: {
            mediaFolder: 'mediaFolder',
            branch: 'develop',
          },
        },
      } as DevServerRequest;

      await localGitMiddleware({ repoPath, logger: console })(req, res);

      expect(status).toHaveBeenCalledTimes(1);
      expect(status).toHaveBeenCalledWith(422);

      expect(json).toHaveBeenCalledTimes(1);
      expect(json).toHaveBeenCalledWith({ error: "Default branch 'develop' doesn't exist" });
    });
  });
});
