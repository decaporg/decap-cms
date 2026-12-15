import { useMemo, useRef } from 'react';

import { getAsset } from '@/core/actions/media';
import { useAppDispatch, useAppSelector } from '@/core/hooks/useRedux';

import type { Medias } from '@/core/reducers/medias';
import type AssetProxy from '@/core/valueObjects/AssetProxy';
import type { CmsCollectionState, CmsEntry, CmsEntryField } from '@/lib/util/index';

export type GetAsset = (path: string, field?: CmsEntryField) => AssetProxy;

/**
 * The `getAsset` handed to widgets, previews and entry cards.
 *
 * `getAsset` answers from the asset cache (`state.medias`); for an asset that is
 * not cached yet it starts the load and returns the empty placeholder SVG.
 * Consumers resolve it in an effect keyed on this function's identity (DCMS-1036
 * moved the call out of render), so the identity has to change once a load
 * settles - otherwise every image that was not cached at mount keeps showing the
 * empty placeholder for good.
 *
 * It follows the cache itself rather than an "is anything loading" flag: that
 * flag stays up until the slowest load is done, which would hold back every
 * other image, and it can go up and down between two renders.
 */
export function useGetAsset(collection: CmsCollectionState, getEntry: () => CmsEntry): GetAsset {
  const dispatch = useAppDispatch();
  const medias = useAppSelector((state: { medias: Medias }) => state.medias);

  // The entry is read when an asset is asked for, not bound up front: media
  // paths can depend on it, and a function that changed with it would re-run
  // every consumer's effect on each keystroke.
  const getEntryRef = useRef(getEntry);
  getEntryRef.current = getEntry;

  return useMemo<GetAsset>(
    () => (path, field) => dispatch(getAsset({ collection, entry: getEntryRef.current(), path, field })),
    // `medias` is not read here (`getAsset` reads the cache through the store);
    // it is listed so a fresh function is handed out when the cache changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dispatch, collection, medias],
  );
}
