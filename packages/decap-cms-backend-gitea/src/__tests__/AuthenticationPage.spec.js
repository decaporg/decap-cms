import { fireEvent, render } from '@testing-library/react';
import { PkceAuthenticator } from 'decap-cms-lib-auth';

import AuthenticationPage from '../AuthenticationPage';

jest.mock('decap-cms-lib-auth');

describe('GiteaAuthenticationPage', () => {
  const props = {
    config: { backend: {} },
    inProgress: false,
    onLogin: jest.fn(),
    t: key => key,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requests scopes that Gitea knows', () => {
    const { getByText } = render(<AuthenticationPage {...props} />);

    fireEvent.click(getByText('auth.loginWithGitea'));

    const [auth] = PkceAuthenticator.mock.instances;
    expect(auth.authenticate).toHaveBeenCalledTimes(1);
    expect(auth.authenticate.mock.calls[0][0]).toEqual({ scope: 'read:user write:repository' });
  });

  it('falls back to the old scope when Gitea cannot change an existing grant', () => {
    PkceAuthenticator.prototype.completeAuth.mockImplementationOnce(cb =>
      cb(new Error('server_error: a grant exists with different scope')),
    );
    render(<AuthenticationPage {...props} />);

    const [auth] = PkceAuthenticator.mock.instances;
    expect(auth.authenticate).toHaveBeenCalledTimes(1);
    expect(auth.authenticate.mock.calls[0][0]).toEqual({ scope: 'repository' });
  });
});
