/**
 * Top navigation bar. What it shows depends on who is looking:
 * visitors get log in / sign up, users get events and bookings, admins also get the admin area.
 */
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/** Style for a navigation link; the current page's link is highlighted. */
function linkClass({ isActive }) {
  return `rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav aria-label="Main" className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/events" className="text-lg font-bold text-indigo-600">
          🎟️ EventByte
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          {user ? (
            <>
              <NavLink to="/events" className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/my-bookings" className={linkClass}>
                My bookings
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              )}
              <span className="ml-2 hidden text-sm text-slate-500 sm:inline">{user.name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link
                to="/register"
                className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}