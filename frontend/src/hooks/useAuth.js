/**
 * Access the login state and actions from any component inside <AuthProvider>:
 *   const { user, isLoading, login, register, logout } = useAuth();
 */
import { useContext } from 'react';
import { AuthContext } from '../context/authContext';

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>');
  }
  return context;
}