/**
 * Route guard. Wrap routes in it to protect them:
 *
 *   <Route element={<RequireAuth />}>                 // any logged-in user
 *   <Route element={<RequireAuth role="admin" />}>    // admins only
 *
 * Logged-out visitors are sent to /login (and returned to where they were going
 * afterwards); logged-in users without the required role are sent to the events page.
 * This hides pages for a better experience; the real enforcement is on the API.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LoadingScreen } from './LoadingScreen';

export function RequireAuth({ role }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen label="Checking your session…" />;
  }

  if (!user) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (role && user.role !== role) {
    return <Navigate to="/events" replace />;
  }

  return <Outlet />;
}