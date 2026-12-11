import { describe, it, expect, vi } from 'vitest';
import { AxiosError } from 'axios';
import { createApiClient } from './apiClient';

/**
 * Build a fake network layer for axios. `respond(config)` returns
 * { status, data } for a request, or throws to simulate a dropped connection.
 * Nothing real is called: the tests exercise our client's behaviour only.
 */
function fakeAdapter(respond) {
  return async (config) => {
    const { status, data } = await respond(config);
    const response = { status, data, statusText: '', headers: {}, config };
    if (status >= 400) {
      throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response);
    }
    return response;
  };
}

/** A client wired to a fake network; returns the client plus the spies. */
function setUp({ token = null, respond = async () => ({ status: 200, data: {} }) } = {}) {
  const onUnauthorized = vi.fn();
  const adapter = vi.fn(fakeAdapter(respond));
  const client = createApiClient({
    baseURL: 'http://api.test/api',
    getToken: () => token,
    onUnauthorized,
    adapter,
  });
  return { client, onUnauthorized, adapter };
}

describe('apiClient', () => {
  describe('authentication header', () => {
    it('sends the stored token as a Bearer header', async () => {
      const { client, adapter } = setUp({ token: 'abc123' });

      await client.get('/events');

      expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer abc123');
    });

    it('sends no Authorization header when logged out', async () => {
      const { client, adapter } = setUp({ token: null });

      await client.get('/events');

      expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined();
    });
  });

  describe('error handling', () => {
    it("turns the API's error format into an ApiError with status, code, message and details", async () => {
      const { client } = setUp({
        respond: async () => ({
          status: 400,
          data: {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Validation failed',
              details: [{ field: 'email', message: 'Invalid email address' }],
            },
          },
        }),
      });

      await expect(client.post('/auth/register', {})).rejects.toMatchObject({
        name: 'ApiError',
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: [{ field: 'email', message: 'Invalid email address' }],
      });
    });

    it('reports a dropped connection as NETWORK_ERROR with a friendly message', async () => {
      const { client } = setUp({
        respond: async () => {
          throw new AxiosError('Network Error', 'ERR_NETWORK');
        },
      });

      await expect(client.get('/events')).rejects.toMatchObject({
        name: 'ApiError',
        code: 'NETWORK_ERROR',
        message: expect.stringContaining('Cannot reach the server'),
      });
    });

    it('reports an unreadable error response as UNKNOWN_ERROR', async () => {
      const { client } = setUp({
        respond: async () => ({ status: 502, data: '<html>Bad Gateway</html>' }),
      });

      await expect(client.get('/events')).rejects.toMatchObject({
        name: 'ApiError',
        status: 502,
        code: 'UNKNOWN_ERROR',
        message: expect.any(String),
      });
    });
  });

  describe('expired sessions', () => {
    it.each(['INVALID_TOKEN', 'AUTHENTICATION_REQUIRED'])(
      'calls onUnauthorized when the API answers 401 %s',
      async (code) => {
        const { client, onUnauthorized } = setUp({
          token: 'stale',
          respond: async () => ({ status: 401, data: { error: { code, message: 'Log in' } } }),
        });

        await expect(client.get('/events')).rejects.toMatchObject({ code });

        expect(onUnauthorized).toHaveBeenCalledTimes(1);
      }
    );

    it('does not treat wrong login credentials as an expired session', async () => {
      const { client, onUnauthorized } = setUp({
        respond: async () => ({
          status: 401,
          data: { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
        }),
      });

      await expect(client.post('/auth/login', {})).rejects.toMatchObject({
        code: 'INVALID_CREDENTIALS',
      });

      expect(onUnauthorized).not.toHaveBeenCalled();
    });
  });
});