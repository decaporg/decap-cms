import NetlifyAuthenticator from '../netlify-auth';

describe('NetlifyAuthenticator', () => {
  afterEach(() => {
    delete global.fetch;
  });

  it('should send the refresh token in the request body', async () => {
    const credentials = { token: 'new-access-token', refresh_token: 'new-refresh-token' };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => credentials,
    });
    const authenticator = new NetlifyAuthenticator({
      base_url: 'https://api.example.com',
      site_id: 'cms.example.com',
    });
    const refreshToken = 'old refresh&token=secret';

    await expect(
      authenticator.refresh({ provider: 'bitbucket', refresh_token: refreshToken }),
    ).resolves.toEqual(credentials);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.com/auth/refresh?provider=bitbucket&site_id=cms.example.com',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ refresh_token: refreshToken }).toString(),
      },
    );
  });

  it('rejects a JSON error from the refresh endpoint', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ message: 'Service unavailable' }),
    });
    const authenticator = new NetlifyAuthenticator();

    await expect(
      authenticator.refresh({ provider: 'bitbucket', refresh_token: 'old-refresh-token' }),
    ).rejects.toMatchObject({
      message: 'Failed to refresh token: 503: Service unavailable',
      status: 503,
    });
  });

  it('rejects a refresh error without a JSON body', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => {
        throw new SyntaxError('Unexpected token');
      },
    });
    const authenticator = new NetlifyAuthenticator();

    await expect(
      authenticator.refresh({ provider: 'bitbucket', refresh_token: 'old-refresh-token' }),
    ).rejects.toMatchObject({ message: 'Failed to refresh token: 400', status: 400 });
  });

  it.each([
    [{ error: 'invalid_grant' }, 'Invalid token refresh response: invalid_grant'],
    [{ refresh_token: 'new-refresh-token' }, 'Invalid token refresh response'],
    [{ token: ' ', refresh_token: 'new-refresh-token' }, 'Invalid token refresh response'],
  ])('rejects a 200 refresh response with invalid credentials: %j', async (body, message) => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });
    const authenticator = new NetlifyAuthenticator();

    await expect(
      authenticator.refresh({ provider: 'bitbucket', refresh_token: 'old-refresh-token' }),
    ).rejects.toMatchObject({ message, status: 200 });
  });

  it.each([{ token: 'new-access-token' }, { token: 'new-access-token', refresh_token: ' ' }])(
    'keeps the current refresh token when the response has no new one: %j',
    async body => {
      global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });
      const authenticator = new NetlifyAuthenticator();

      await expect(
        authenticator.refresh({ provider: 'bitbucket', refresh_token: 'old-refresh-token' }),
      ).resolves.toEqual({ token: 'new-access-token', refresh_token: 'old-refresh-token' });
    },
  );

  describe('popup messages', () => {
    const success = 'authorization:github:success:{"token":"abc"}';

    it('answers the handshake from the origin of a base_url that has a path', () => {
      const authenticator = new NetlifyAuthenticator({
        base_url: 'https://auth.example.com/oauth/',
      });
      authenticator.authWindow = { postMessage: jest.fn() };
      const handler = authenticator.handshakeCallback({ provider: 'github' }, jest.fn());

      handler({ origin: 'https://auth.example.com', data: 'authorizing:github' });

      expect(authenticator.authWindow.postMessage).toHaveBeenCalledWith(
        'authorizing:github',
        'https://auth.example.com',
      );
    });

    it('accepts the token from the origin of a base_url that has a path', () => {
      const authenticator = new NetlifyAuthenticator({
        base_url: 'https://auth.example.com/oauth',
      });
      authenticator.authWindow = { close: jest.fn() };
      const cb = jest.fn();
      const handler = authenticator.authorizeCallback({ provider: 'github' }, cb);

      handler({ origin: 'https://auth.example.com', data: success });

      expect(cb).toHaveBeenCalledWith(null, { token: 'abc' });
    });

    it('ignores messages from other origins', () => {
      const authenticator = new NetlifyAuthenticator({
        base_url: 'https://auth.example.com/oauth',
      });
      authenticator.authWindow = { close: jest.fn() };
      const cb = jest.fn();
      const handler = authenticator.authorizeCallback({ provider: 'github' }, cb);

      handler({ origin: 'https://other.example.com', data: success });

      expect(cb).not.toHaveBeenCalled();
    });
  });
});
