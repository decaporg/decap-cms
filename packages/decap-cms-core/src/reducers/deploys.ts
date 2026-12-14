import { produce } from 'immer';

import {
  DEPLOY_PREVIEW_REQUEST,
  DEPLOY_PREVIEW_SUCCESS,
  DEPLOY_PREVIEW_FAILURE,
} from '../actions/deploys';
import {
  UNPUBLISHED_ENTRY_PERSIST_REQUEST,
  UNPUBLISHED_ENTRY_PERSIST_SUCCESS,
  UNPUBLISHED_ENTRY_PUBLISH_SUCCESS,
  UNPUBLISHED_ENTRY_DELETE_SUCCESS,
} from '../actions/editorialWorkflow';

import type { DeploysAction } from '../actions/deploys';
import type { EditorialWorkflowAction } from '../types/redux';

export type Deploys = {
  [key: string]: {
    isFetching: boolean;
    url?: string;
    status?: string;
  };
};

const defaultState: Deploys = {};

const deploys = produce((state: Deploys, action: DeploysAction | EditorialWorkflowAction) => {
  switch (action.type) {
    /**
     * A preview belongs to one revision of one draft. Once the draft is saved again,
     * published or deleted, the stored link points at a deploy of something else, and
     * a new draft that reuses the slug would show it. Forget it; the editor asks again.
     */
    case UNPUBLISHED_ENTRY_PERSIST_REQUEST:
    case UNPUBLISHED_ENTRY_PERSIST_SUCCESS:
    case UNPUBLISHED_ENTRY_PUBLISH_SUCCESS:
    case UNPUBLISHED_ENTRY_DELETE_SUCCESS: {
      const { collection, slug } = (action as EditorialWorkflowAction).payload!;
      delete state[`${collection}.${slug}`];
      break;
    }

    case DEPLOY_PREVIEW_REQUEST: {
      const { collection, slug } = (action as DeploysAction).payload;
      const key = `${collection}.${slug}`;
      state[key] = { isFetching: true, status: 'PENDING' };
      break;
    }

    case DEPLOY_PREVIEW_SUCCESS: {
      const { collection, slug, url, status } = (
        action as Extract<DeploysAction, { type: typeof DEPLOY_PREVIEW_SUCCESS }>
      ).payload;
      const key = `${collection}.${slug}`;
      // Forgotten since the lookup started: the answer is for an older revision.
      if (!state[key]) {
        break;
      }
      state[key].isFetching = false;
      state[key].url = url;
      state[key].status = status;
      break;
    }

    case DEPLOY_PREVIEW_FAILURE: {
      const { collection, slug } = (action as DeploysAction).payload;
      const key = `${collection}.${slug}`;
      if (!state[key]) {
        break;
      }
      state[key].isFetching = false;
      state[key].url = undefined;
      state[key].status = 'PENDING';
      break;
    }
  }
}, defaultState);

export function selectDeployPreview(state: Deploys, collection: string, slug: string) {
  return state[`${collection}.${slug}`];
}

export default deploys;
