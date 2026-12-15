import { Map } from 'immutable';
import configureMockStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import { mocked } from 'jest-mock';

import { getAsset, ADD_ASSET, LOAD_ASSET_REQUEST } from '../media';
import { selectMediaFilePath, selectMediaFilePublicPath } from '../../reducers/entries';
import AssetProxy from '../../valueObjects/AssetProxy';

import type { Collection, EntryMap, State } from '../../types/redux';
import type { AnyAction } from 'redux';
import type { ThunkDispatch } from 'redux-thunk';

const middlewares = [thunk];
const mockStore = configureMockStore<Partial<State>, ThunkDispatch<State, {}, AnyAction>>(
  middlewares,
);
const mockedSelectMediaFilePath = mocked(selectMediaFilePath);
const mockedSelectMediaFilePublicPath = mocked(selectMediaFilePublicPath);

jest.mock('../../reducers/entries');
jest.mock('../mediaLibrary');

describe('media', () => {
  const emptyAsset = new AssetProxy({
    path: 'empty.svg',
    file: new File([`<svg xmlns="http://www.w3.org/2000/svg"></svg>`], 'empty.svg', {
      type: 'image/svg+xml',
    }),
  });

  describe('getAsset', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    global.URL = { createObjectURL: jest.fn() };

    beforeEach(() => {
      jest.resetAllMocks();
    });

    it('should return empty asset for null path', () => {
      const store = mockStore({});

      const payload = { collection: null, entryPath: null, entry: null, path: null };

      // TODO change to proper payload when immutable is removed
      //  from 'collections' and 'entries' state slices
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const result = store.dispatch(getAsset(payload));
      const actions = store.getActions();
      expect(actions).toHaveLength(0);
      expect(result).toEqual(emptyAsset);
    });

    it('should return asset from medias state', () => {
      const path = 'static/media/image.png';
      const asset = new AssetProxy({ file: new File([], 'empty'), path });
      const store = mockStore({
        // TODO change to proper store data when immutable is removed
        //  from 'config' state slice
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        config: Map(),
        medias: {
          [path]: { asset, isLoading: false, error: null },
        },
      });

      mockedSelectMediaFilePath.mockReturnValue(path);
      const payload = { collection: Map(), entry: Map({ path: 'entryPath' }), path };

      // TODO change to proper payload when immutable is removed
      //  from 'collections' and 'entries' state slices
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const result = store.dispatch(getAsset(payload));
      const actions = store.getActions();
      expect(actions).toHaveLength(0);

      expect(result).toBe(asset);
      expect(mockedSelectMediaFilePath).toHaveBeenCalledTimes(1);
      expect(mockedSelectMediaFilePath).toHaveBeenCalledWith(
        store.getState().config,
        payload.collection,
        payload.entry,
        path,
        undefined,
      );
    });

    it('should return uploaded asset when requested by its public folder path', () => {
      const path = '/images/posts/uploaded-image.webp';
      const repositoryPath = 'static/images/posts/uploaded-image.webp';

      const asset = new AssetProxy({
        path: repositoryPath,
        url: 'blob:https://example.com/test-image',
        file: new File([], 'uploaded-image.webp', { type: 'image/webp' }),
      });

      const store = mockStore({
        config: {
          backend: { name: 'test-repo' },
          collections: [],
          error: undefined,
          isFetching: false,
          media_folder: 'static/images/posts',
          public_folder: '/images/posts',
        },
        medias: {
          [repositoryPath]: { asset, isLoading: false, error: null },
        },
      });

      const actualEntries = jest.requireActual('../../reducers/entries');

      mockedSelectMediaFilePath.mockImplementation(actualEntries.selectMediaFilePath);

      mockedSelectMediaFilePublicPath.mockImplementation(actualEntries.selectMediaFilePublicPath);

      const payload = {
        collection: Map() as unknown as Collection,
        entry: Map({ path: 'content/posts/example.md' }) as unknown as EntryMap,
        path,
      };

      const result = store.dispatch(getAsset(payload));

      expect(result.url).toBe(asset.url);
      expect(result.path).toBe(repositoryPath);
      expect(result === asset).toBe(true);
      expect(store.getActions()).toHaveLength(0);
    });

    it.each([
      ['/images/posts/image.webp', 'static/images/posts/image.webp', false],
      ['https://example.com/image.webp', 'static/images/posts/image.webp', true],
      ['/images/other/image.webp', 'static/images/posts/image.webp', true],
      ['/images/posts/_transformations/webp/image.webp', 'static/images/posts/image.webp', true],
    ])('should preserve the original URL for %s', (path, repositoryPath, hasCachedAsset) => {
      const actualEntries = jest.requireActual('../../reducers/entries');

      mockedSelectMediaFilePath.mockImplementation(actualEntries.selectMediaFilePath);
      mockedSelectMediaFilePublicPath.mockImplementation(actualEntries.selectMediaFilePublicPath);

      const asset = new AssetProxy({
        path: repositoryPath,
        url: 'blob:https://example.com/test-image',
      });

      const store = mockStore({
        config: {
          backend: { name: 'test-repo' },
          collections: [],
          error: undefined,
          isFetching: false,
          media_folder: 'static/images/posts',
          public_folder: '/images/posts',
        },
        medias: hasCachedAsset
          ? { [repositoryPath]: { asset, isLoading: false, error: null } }
          : {},
      });

      const result = store.dispatch(
        getAsset({
          collection: Map() as unknown as Collection,
          entry: Map({ path: 'content/posts/example.md' }) as unknown as EntryMap,
          path,
        }),
      );

      expect(result.url).toBe(path);
      expect(result.path).toBe(path);
    });

    it('should resolve uploaded assets from a custom collection media folder', () => {
      const path = '/images/team/profile.webp';
      const repositoryPath = 'static/images/team/profile.webp';
      const actualEntries = jest.requireActual('../../reducers/entries');

      mockedSelectMediaFilePath.mockImplementation(actualEntries.selectMediaFilePath);
      mockedSelectMediaFilePublicPath.mockImplementation(actualEntries.selectMediaFilePublicPath);

      const asset = new AssetProxy({
        path: repositoryPath,
        url: 'blob:https://example.com/profile-image',
      });

      const store = mockStore({
        config: {
          backend: { name: 'test-repo' },
          collections: [],
          error: undefined,
          isFetching: false,
          media_folder: 'static/images/posts',
          public_folder: '/images/posts',
        },
        medias: {
          [repositoryPath]: { asset, isLoading: false, error: null },
        },
      });

      const result = store.dispatch(
        getAsset({
          collection: Map({
            folder: 'content/team/authors',
            media_folder: '../../../static/images/team',
            public_folder: '/images/team',
          }) as unknown as Collection,
          entry: Map({
            path: 'content/team/authors/profile.md',
          }) as unknown as EntryMap,
          path,
        }),
      );

      expect(result.url).toBe(asset.url);
      expect(result.path).toBe(repositoryPath);
      expect(result === asset).toBe(true);
      expect(store.getActions()).toHaveLength(0);
    });

    it('should create asset for absolute path when not in medias state', () => {
      const path = 'https://asset.netlify.com/image.png';

      const asset = new AssetProxy({ url: path, path });
      const store = mockStore({
        medias: {},
      });

      mockedSelectMediaFilePath.mockReturnValue(path);
      const payload = { collection: null, entryPath: null, path };

      // TODO change to proper payload when immutable is removed
      //  from 'collections' state slice
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const result = store.dispatch(getAsset(payload));
      const actions = store.getActions();
      expect(actions).toHaveLength(1);
      expect(actions[0]).toEqual({
        type: ADD_ASSET,
        payload: asset,
      });
      expect(result).toEqual(asset);
    });

    it('should return empty asset and initiate load when not in medias state', () => {
      const path = 'static/media/image.png';
      const store = mockStore({
        medias: {},
      });

      mockedSelectMediaFilePath.mockReturnValue(path);
      const payload = { path };

      // TODO change to proper payload when immutable is removed
      //  from 'collections' and 'entries' state slices
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const result = store.dispatch(getAsset(payload));
      const actions = store.getActions();
      expect(actions).toHaveLength(1);
      expect(actions[0]).toEqual({
        type: LOAD_ASSET_REQUEST,
        payload: { path },
      });
      expect(result).toEqual(emptyAsset);
    });

    it('should return asset with original path on load error', () => {
      const path = 'static/media/image.png';
      const resolvePath = 'resolvePath';
      const store = mockStore({
        medias: {
          [resolvePath]: {
            asset: undefined,
            error: new Error('test'),
            isLoading: false,
          },
        },
      });

      mockedSelectMediaFilePath.mockReturnValue(resolvePath);
      const payload = { path };

      // TODO change to proper payload when immutable is removed
      //  from 'collections' and 'entries' state slices
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const result = store.dispatch(getAsset(payload));
      const actions = store.getActions();

      const asset = new AssetProxy({ url: path, path: resolvePath });
      expect(actions).toHaveLength(1);
      expect(actions[0]).toEqual({
        type: ADD_ASSET,
        payload: asset,
      });
      expect(result).toEqual(asset);
    });
  });
});
