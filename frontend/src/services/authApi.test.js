import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api } from './api';
import { authApi } from './authApi';

// Replace the real HTTP client so we only check which endpoint each function calls
vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

describe('authApi', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('register posts the details to /auth/register and returns the new user', async () => {
    api.post.mockResolvedValue({ data: { user: { id: '1', name: 'Asha' } } });
    const details = { name: 'Asha', email: 'asha@example.com', password: 'Secret123!' };

    const user = await authApi.register(details);

    expect(api.post).toHaveBeenCalledWith('/auth/register', details);
    expect(user).toEqual({ id: '1', name: 'Asha' });
  });

  it('login posts the credentials to /auth/login and returns { token, user }', async () => {
    api.post.mockResolvedValue({ data: { token: 't0ken', user: { id: '1' } } });
    const credentials = { email: 'asha@example.com', password: 'Secret123!' };

    const result = await authApi.login(credentials);

    expect(api.post).toHaveBeenCalledWith('/auth/login', credentials);
    expect(result).toEqual({ token: 't0ken', user: { id: '1' } });
  });

  it('me gets /auth/me and returns the current user', async () => {
    api.get.mockResolvedValue({ data: { user: { id: '1', role: 'admin' } } });

    const user = await authApi.me();

    expect(api.get).toHaveBeenCalledWith('/auth/me');
    expect(user).toEqual({ id: '1', role: 'admin' });
  });
});