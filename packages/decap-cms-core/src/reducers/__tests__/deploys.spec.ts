import deploys, { selectDeployPreview } from '../deploys';
import {
  DEPLOY_PREVIEW_REQUEST,
  DEPLOY_PREVIEW_SUCCESS,
  DEPLOY_PREVIEW_FAILURE,
} from '../../actions/deploys';
import {
  UNPUBLISHED_ENTRY_PERSIST_REQUEST,
  UNPUBLISHED_ENTRY_PERSIST_SUCCESS,
  UNPUBLISHED_ENTRY_PUBLISH_SUCCESS,
  UNPUBLISHED_ENTRY_DELETE_SUCCESS,
} from '../../actions/editorialWorkflow';

describe('deploys reducer', () => {
  it('should return the default state', () => {
    const result = deploys(undefined, { type: 'UNKNOWN' } as never);
    expect(result).toEqual({});
  });

  describe('DEPLOY_PREVIEW_REQUEST', () => {
    it('should set isFetching to true and status to PENDING', () => {
      const result = deploys(undefined, {
        type: DEPLOY_PREVIEW_REQUEST,
        payload: { collection: 'posts', slug: 'my-post' },
      });
      expect(result['posts.my-post']).toEqual({ isFetching: true, status: 'PENDING' });
    });

    it('should clear stale url and replace status with PENDING', () => {
      const staleState = {
        'posts.my-post': {
          isFetching: false,
          url: 'https://production.example.com/posts/my-post',
          status: 'SUCCESS',
        },
      };
      const result = deploys(staleState, {
        type: DEPLOY_PREVIEW_REQUEST,
        payload: { collection: 'posts', slug: 'my-post' },
      });
      expect(result['posts.my-post']).toEqual({ isFetching: true, status: 'PENDING' });
      expect(result['posts.my-post'].url).toBeUndefined();
    });
  });

  describe('DEPLOY_PREVIEW_SUCCESS', () => {
    it('should store the deploy preview url and status', () => {
      const initialState = {
        'posts.my-post': { isFetching: true },
      };
      const result = deploys(initialState, {
        type: DEPLOY_PREVIEW_SUCCESS,
        payload: {
          collection: 'posts',
          slug: 'my-post',
          url: 'https://preview.example.com/posts/my-post',
          status: 'SUCCESS',
        },
      });
      expect(result['posts.my-post']).toEqual({
        isFetching: false,
        url: 'https://preview.example.com/posts/my-post',
        status: 'SUCCESS',
      });
    });
  });

  describe('DEPLOY_PREVIEW_FAILURE', () => {
    it('should set isFetching to false and status to PENDING', () => {
      const initialState = {
        'posts.my-post': { isFetching: true, status: 'PENDING' },
      };
      const result = deploys(initialState, {
        type: DEPLOY_PREVIEW_FAILURE,
        payload: { collection: 'posts', slug: 'my-post' },
      });
      expect(result['posts.my-post'].isFetching).toBe(false);
      expect(result['posts.my-post'].status).toBe('PENDING');
    });

    it('should clear url and replace status with PENDING to prevent stale data', () => {
      const initialState = {
        'posts.my-post': {
          isFetching: true,
          url: 'https://production.example.com/posts/my-post',
          status: 'SUCCESS',
        },
      };
      const result = deploys(initialState, {
        type: DEPLOY_PREVIEW_FAILURE,
        payload: { collection: 'posts', slug: 'my-post' },
      });
      expect(result['posts.my-post']).toEqual({
        isFetching: false,
        url: undefined,
        status: 'PENDING',
      });
    });
  });

  describe('forgetting a draft preview', () => {
    function loaded() {
      return {
        'posts.my-post': {
          isFetching: false,
          url: 'https://revision-a.example.pages.dev/posts/my-post',
          status: 'SUCCESS',
        },
        'posts.other-post': {
          isFetching: false,
          url: 'https://other.example.pages.dev/posts/other-post',
          status: 'SUCCESS',
        },
      };
    }

    it.each([
      UNPUBLISHED_ENTRY_PERSIST_REQUEST,
      UNPUBLISHED_ENTRY_PERSIST_SUCCESS,
      UNPUBLISHED_ENTRY_PUBLISH_SUCCESS,
      UNPUBLISHED_ENTRY_DELETE_SUCCESS,
    ])('drops only that entry on %s', type => {
      const result = deploys(loaded(), {
        type,
        payload: { collection: 'posts', slug: 'my-post' },
      } as never);
      expect(result['posts.my-post']).toBeUndefined();
      expect(result['posts.other-post']).toEqual(loaded()['posts.other-post']);
    });

    it('ignores a lookup result that arrives after the entry was forgotten', () => {
      const result = deploys(
        {},
        {
          type: DEPLOY_PREVIEW_SUCCESS,
          payload: {
            collection: 'posts',
            slug: 'my-post',
            url: 'https://revision-a.example.pages.dev/posts/my-post',
            status: 'SUCCESS',
          },
        },
      );
      expect(result).toEqual({});
    });

    it('ignores a lookup failure that arrives after the entry was forgotten', () => {
      const result = deploys(
        {},
        {
          type: DEPLOY_PREVIEW_FAILURE,
          payload: { collection: 'posts', slug: 'my-post' },
        },
      );
      expect(result).toEqual({});
    });
  });

  describe('selectDeployPreview', () => {
    it('should return the deploy preview for a given collection and slug', () => {
      const state = {
        'posts.my-post': {
          isFetching: false,
          url: 'https://preview.example.com/posts/my-post',
          status: 'SUCCESS',
        },
      };
      expect(selectDeployPreview(state, 'posts', 'my-post')).toBe(state['posts.my-post']);
    });

    it('should return undefined for unknown collection/slug', () => {
      expect(selectDeployPreview({}, 'posts', 'unknown')).toBeUndefined();
    });
  });
});
