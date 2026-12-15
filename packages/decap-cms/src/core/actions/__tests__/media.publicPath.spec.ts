import configureMockStore from 'redux-mock-store';
import { thunk } from 'redux-thunk';
import { describe, expect, it } from 'vitest';

import { getAsset } from '@/core/actions/media';
import { createAssetProxy } from '@/core/valueObjects/AssetProxy';

import type { CmsCollectionState, CmsEntry } from '@/lib/util/index';

const mockStore = configureMockStore([thunk]);

// decaporg #8112: an upload is cached under its repository path, while the entry
// stores its public path, which only works once the site has been deployed.
describe('getAsset with a public folder path', () => {
  const config = { media_folder: 'static/images/posts', public_folder: '/images/posts' };
  const posts = {
    name: 'posts',
    type: 'folder_based_collection',
    folder: 'content/posts',
    fields: [],
  } as unknown as CmsCollectionState;

  function resolve(path: string, cachedPath?: string, collection: CmsCollectionState = posts) {
    const asset = cachedPath ? createAssetProxy({ path: cachedPath, url: 'blob:upload' }) : undefined;
    const store = mockStore({
      config,
      medias: cachedPath ? { [cachedPath]: { asset, isLoading: false, error: null } } : {},
    });
    const entry = { slug: 'example', path: `${collection.folder}/example.md`, data: {} } as unknown as CmsEntry;
    return store.dispatch(getAsset({ collection, entry, path }) as never) as unknown as { url: string };
  }

  it('returns the upload for its public path', () => {
    expect(resolve('/images/posts/new.webp', 'static/images/posts/new.webp').url).toBe('blob:upload');
  });

  it("returns the upload from a collection's own media folder", () => {
    const team = {
      ...posts,
      folder: 'content/team/authors',
      media_folder: '../../../static/images/team',
      public_folder: '/images/team',
    } as unknown as CmsCollectionState;

    expect(resolve('/images/team/new.webp', 'static/images/team/new.webp', team).url).toBe('blob:upload');
  });

  it.each([
    ['nothing is cached', '/images/posts/image.webp', undefined],
    ['the URL is on another site', 'https://example.com/image.webp', 'static/images/posts/image.webp'],
    ['the folder is another one', '/images/other/image.webp', 'static/images/posts/image.webp'],
    ['the file is below the folder', '/images/posts/_thumbs/image.webp', 'static/images/posts/image.webp'],
  ])('keeps the original URL when %s', (_, path, cachedPath) => {
    expect(resolve(path, cachedPath).url).toBe(path);
  });
});
