/**
 * The one place that talks HTTP to the backend.
 *
 * - attaches the logged-in user's token to every request
 * - turns every failure into an ApiError the UI can show
 * - tells the app when the session has expired so it can log the user out
 */
import axios from 'axios';
import { ApiError } from '../utils/ApiError';

/** 401 codes that mean "your login is no longer valid" (as opposed to "wrong password"). */
const SESSION_EXPIRED_CODES = ['INVALID_TOKEN', 'AUTHENTICATION_REQUIRED'];

/** Convert whatever axios threw into an ApiError. */
function toApiError(error) {
  const response = error.response;

  if (!response) {
    return new ApiError({
      code: 'NETWORK_ERROR',
      message: 'Cannot reach the server. Check your connection and try again.',
    });
  }

  const apiError = response.data?.error;
  if (apiError?.code && apiError?.message) {
    return new ApiError({
      status: response.status,
      code: apiError.code,
      message: apiError.message,
      details: apiError.details,
    });
  }

  return new ApiError({
    status: response.status,
    code: 'UNKNOWN_ERROR',
    message: 'Something went wrong. Please try again.',
  });
}

/**
 * @param {object} options
 * @param {string} options.baseURL e.g. http://localhost:5000/api
 * @param {() => string|null} options.getToken returns the current token, if logged in
 * @param {() => void} options.onUnauthorized called when the session has expired
 * @param {Function} [options.adapter] replaces the network layer (used by tests)
 */
export function createApiClient({ baseURL, getToken, onUnauthorized, adapter }) {
  const client = axios.create({ baseURL, adapter });

  client.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const apiError = toApiError(error);
      if (SESSION_EXPIRED_CODES.includes(apiError.code)) {
        onUnauthorized();
      }
      return Promise.reject(apiError);
    }
  );

  return client;
}