import configureMockStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import { fromJS } from 'immutable';

import { currentBackend } from '../../backend';
import {
  DEPLOY_PREVIEW_FAILURE,
  DEPLOY_PREVIEW_REQUEST,
  DEPLOY_PREVIEW_SUCCESS,
  loadDeployPreview,
} from '../deploys';

jest.mock('../../backend');

const mockStore = configureMockStore([thunk]);
const mockedCurrentBackend = currentBackend as unknown as jest.Mock;

describe('loadDeployPreview', () => {
  const collection = fromJS({ name: 'posts' });
  const entry = fromJS({ slug: 'my-post' });

  function setup(getDeployPreview: jest.Mock) {
    mockedCurrentBackend.mockReturnValue({ getDeployPreview });
    return mockStore({ config: {}, deploys: {} });
  }

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('stores the preview the backend finds', async () => {
    const store = setup(
      jest.fn().mockResolvedValue({ url: 'https://b.example', status: 'SUCCESS' }),
    );
    const controller = new AbortController();

    await store.dispatch(
      loadDeployPreview(collection, 'my-post', entry, false, {
        signal: controller.signal,
      }) as never,
    );

    expect(store.getActions().map(action => action.type)).toEqual([
      DEPLOY_PREVIEW_REQUEST,
      DEPLOY_PREVIEW_SUCCESS,
    ]);
  });

  it('stores nothing when cancelled while the backend was answering', async () => {
    // The cancelled lookup may be reading an older revision, and a newer lookup
    // already owns this entry's state.
    const controller = new AbortController();
    const store = setup(
      jest.fn(async () => {
        controller.abort();
        return { url: 'https://a.example', status: 'SUCCESS' };
      }),
    );

    await store.dispatch(
      loadDeployPreview(collection, 'my-post', entry, false, {
        signal: controller.signal,
      }) as never,
    );

    const types = store.getActions().map(action => action.type);
    expect(types).toEqual([DEPLOY_PREVIEW_REQUEST]);
    expect(types).not.toContain(DEPLOY_PREVIEW_SUCCESS);
    expect(types).not.toContain(DEPLOY_PREVIEW_FAILURE);
  });

  it('reports no failure when cancelled before the backend found anything', async () => {
    const controller = new AbortController();
    const store = setup(
      jest.fn(async () => {
        controller.abort();
        return undefined;
      }),
    );

    await store.dispatch(
      loadDeployPreview(collection, 'my-post', entry, false, {
        signal: controller.signal,
      }) as never,
    );

    expect(store.getActions().map(action => action.type)).toEqual([DEPLOY_PREVIEW_REQUEST]);
  });
});
