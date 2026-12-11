/**
 * Holds who is logged in, keeps them logged in across page refreshes,
 * and logs them out when the server says their session has expired.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext';
import { authApi } from '../services/authApi';
import { setUnauthorizedHandler } from '../services/api';
import { tokenStorage } from '../services/tokenStorage';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" while a stored token is being checked; logged-out visitors see no spinner
  const [isLoading, setIsLoading] = useState(() => tokenStorage.get() !== null);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  // On first load, find out who a stored token belongs to (if it is still valid)
  useEffect(() => {
    if (!tokenStorage.get()) {
      return undefined;
    }
    let cancelled = false;

    authApi
      .me()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch(() => tokenStorage.clear()) // expired or invalid: start logged out
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // If any later request is rejected as "session expired", log the user out
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(() => {});
  }, [logout]);

  const login = useCallback(async (credentials) => {
    const { token, user: loggedInUser } = await authApi.login(credentials);
    tokenStorage.set(token);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  /** Create the account, then log in with the same credentials. */
  const register = useCallback(
    async (details) => {
      await authApi.register(details);
      return login({ email: details.email, password: details.password });
    },
    [login]
  );

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}