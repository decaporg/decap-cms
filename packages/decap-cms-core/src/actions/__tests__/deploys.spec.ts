import { fromJS } from 'immutable';

import { currentBackend } from '../../backend';
import { DEPLOY_PREVIEW_REQUEST, loadDeployPreview } from '../deploys';

jest.mock('../../backend');

describe('loadDeployPreview', () => {
  it('drops the answer of a cancelled lookup', async () => {
    const controller = new AbortController();
    (currentBackend as jest.Mock).mockReturnValue({
      getDeployPreview: async () => {
        controller.abort();
        return { url: 'https://old.example', status: 'SUCCESS' };
      },
    });
    const dispatch = jest.fn();

    await loadDeployPreview(fromJS({ name: 'posts' }), 'my-post', fromJS({}), false, {
      signal: controller.signal,
    })(dispatch, () => ({ config: {}, deploys: {} } as never));

    expect(dispatch.mock.calls.map(([action]) => action.type)).toEqual([DEPLOY_PREVIEW_REQUEST]);
  });

  it('drops the failure of a cancelled lookup', async () => {
    const controller = new AbortController();
    (currentBackend as jest.Mock).mockReturnValue({
      getDeployPreview: async () => {
        controller.abort();
        throw new Error('stale lookup failed');
      },
    });
    const dispatch = jest.fn();

    await loadDeployPreview(fromJS({ name: 'posts' }), 'my-post', fromJS({}), false, {
      signal: controller.signal,
    })(dispatch, () => ({ config: {}, deploys: {} } as never));

    expect(dispatch.mock.calls.map(([action]) => action.type)).toEqual([DEPLOY_PREVIEW_REQUEST]);
  });
});
