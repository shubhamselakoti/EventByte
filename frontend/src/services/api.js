/**
 * The shared API client used by every service module.
 * The app registers a handler (see AuthProvider) that runs when the session expires.
 */
import { createApiClient } from './apiClient';
import { tokenStorage } from './tokenStorage';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

let unauthorizedHandler = () => {};

/** Register what should happen when the API says the login is no longer valid. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export const api = createApiClient({
  baseURL: API_URL,
  getToken: () => tokenStorage.get(),
  onUnauthorized: () => unauthorizedHandler(),
});