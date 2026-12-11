/**
 * Top navigation bar. What it shows depends on who is looking:
 * visitors get log in / sign up, users get events and bookings, admins also get the admin area.
 * On small screens the links sit behind a Menu button.
 */
import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { TicketMark } from './TicketMark';

/** Style for a navigation link; the current page's link is highlighted. */
function linkClass({ isActive }) {
  return `rounded-lg px-3 py-2 font-medium transition ${
    isActive ? 'bg-cobalt/10 text-cobalt' : 'text-ink-soft hover:bg-mist/60 hover:text-ink'
  }`;
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  // Escape closes the menu
  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate('/login');
  };

  return (
    <nav aria-label="Main" className="sticky top-0 z-30 border-b border-mist bg-white/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 md:flex md:items-center md:justify-between">
        <div className="flex items-center justify-between py-3">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2">
            <TicketMark />
            <span className="font-display text-xl font-extrabold tracking-tight">EventByte</span>
          </Link>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex items-center gap-2 rounded-lg border border-mist px-3 py-2 text-sm font-medium text-ink md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menuOpen ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
            Menu
          </button>
        </div>

        <div
          id="main-menu"
          className={`${menuOpen ? 'flex' : 'hidden'} flex-col gap-1 pb-4 md:flex md:flex-row md:items-center md:pb-0`}
        >
          {user ? (
            <>
              <NavLink to="/events" onClick={closeMenu} className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/my-bookings" onClick={closeMenu} className={linkClass}>
                My bookings
              </NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" onClick={closeMenu} className={linkClass}>
                  Admin
                </NavLink>
              )}
              <span className="px-3 py-2 text-sm text-ink-soft md:ml-2 md:px-0">{user.name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border-2 border-ink/80 px-4 py-2 text-left font-semibold text-ink transition hover:bg-ink hover:text-white md:ml-1"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={closeMenu} className={linkClass}>
                Log in
              </NavLink>
              <Link
                to="/register"
                onClick={closeMenu}
                className="rounded-lg bg-cobalt px-4 py-2 font-semibold text-white transition hover:bg-cobalt-deep"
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