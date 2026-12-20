import * as api from '../API';
import AccessTokenError, { refreshTokenError } from '../AccessTokenError';

describe('Api', () => {
  describe('getPreviewStatus', () => {
    it('should return preview status on matching context', () => {
      expect(api.getPreviewStatus([{ context: 'deploy' }])).toEqual({ context: 'deploy' });
    });

    it('should return undefined on matching context', () => {
      expect(api.getPreviewStatus([{ context: 'other' }])).toBeUndefined();
    });
  });

  describe('requestWithBackoff', () => {
    function forbidden(body) {
      return {
        status: 403,
        ok: false,
        headers: new Headers(),
        json: () => (body instanceof Error ? Promise.reject(body) : Promise.resolve(body)),
      };
    }

    function createApi(response) {
      return {
        buildRequest: jest.fn(req => req),
        requestFunction: jest.fn().mockResolvedValue(response),
      };
    }

    it.each([
      ['a proxy error body without `message`', { error: 'Forbidden: not a member of this site' }],
      ['a null body', null],
      ['a non-string `message`', { message: { detail: 'Forbidden' } }],
      ['an unparseable body', new SyntaxError('Unexpected token')],
    ])('returns a 403 with %s at once instead of retrying', async (_, body) => {
      const instance = createApi(forbidden(body));

      const response = await api.requestWithBackoff(instance, { url: '/pulls' });

      expect(response.status).toBe(403);
      expect(instance.requestFunction).toHaveBeenCalledTimes(1);
      expect(instance.rateLimiter).toBeUndefined();
    });

    it('keeps the parsed 403 body readable for the caller', async () => {
      const body = { error: 'Forbidden: not a member of this site' };
      const instance = createApi(forbidden(body));

      const response = await api.requestWithBackoff(instance, { url: '/pulls' });

      await expect(response.json()).resolves.toEqual(body);
    });

    it('still treats a GitHub rate-limit 403 as a rate limit', async () => {
      const limited = forbidden({ message: 'API rate limit exceeded for user ID 1.' });
      const ok = { status: 200, ok: true, headers: new Headers() };
      const instance = {
        buildRequest: jest.fn(req => req),
        requestFunction: jest.fn().mockResolvedValueOnce(limited).mockResolvedValueOnce(ok),
        // An existing limiter skips the real pause, so the retry runs at once.
        rateLimiter: { acquire: jest.fn().mockResolvedValue(undefined), release: jest.fn() },
      };

      await expect(api.requestWithBackoff(instance, { url: '/pulls' })).resolves.toBe(ok);
      expect(instance.requestFunction).toHaveBeenCalledTimes(2);
    });

    it('throws a permanent access token error at once instead of retrying', async () => {
      const error = new AccessTokenError('Failed to refresh access token', { permanent: true });
      const instance = {
        buildRequest: jest.fn(req => req),
        requestFunction: jest.fn().mockRejectedValue(error),
      };

      await expect(api.requestWithBackoff(instance, { url: '/pulls' })).rejects.toBe(error);
      expect(instance.requestFunction).toHaveBeenCalledTimes(1);
      expect(instance.rateLimiter).toBeUndefined();
    });

    it('still retries an access token error that is not permanent', async () => {
      // git-gateway wraps any failure to get a token, network errors included
      const ok = { status: 200, ok: true, headers: new Headers() };
      const instance = {
        buildRequest: jest.fn(req => req),
        requestFunction: jest
          .fn()
          .mockRejectedValueOnce(new AccessTokenError('Failed getting access token'))
          .mockResolvedValueOnce(ok),
        rateLimiter: { acquire: jest.fn().mockResolvedValue(undefined), release: jest.fn() },
      };

      await expect(api.requestWithBackoff(instance, { url: '/pulls' })).resolves.toBe(ok);
      expect(instance.requestFunction).toHaveBeenCalledTimes(2);
    });
  });

  describe('refreshTokenError', () => {
    function failure(status) {
      return Object.assign(new Error('invalid_grant'), { status });
    }

    it.each([400, 401, 403, 200])('makes a refresh turned down with %i permanent', status => {
      expect(refreshTokenError(failure(status))).toMatchObject({
        name: 'ACCESS_TOKEN_ERROR',
        permanent: true,
        message: 'Failed to refresh access token: invalid_grant',
      });
    });

    it.each([
      ['an outage', failure(503)],
      ['a rate limit', failure(429)],
      ['a network error', new TypeError('Failed to fetch')],
    ])('returns %s unchanged so it is retried', (_, error) => {
      expect(refreshTokenError(error)).toBe(error);
    });
  });
});
