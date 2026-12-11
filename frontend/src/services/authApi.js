/**
 * Authentication endpoints. Each function returns just the data the app needs.
 */
import { api } from './api';

export const authApi = {
  /** Create an account. Resolves to the new user. */
  async register(details) {
    const { data } = await api.post('/auth/register', details);
    return data.user;
  },

  /** Log in. Resolves to { token, user }. */
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    return { token: data.token, user: data.user };
  },

  /** Fetch the user the stored token belongs to. */
  async me() {
    const { data } = await api.get('/auth/me');
    return data.user;
  },
};