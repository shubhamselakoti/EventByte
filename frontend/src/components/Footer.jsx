/**
 * Page footer: the brand, a few useful links (which depend on whether you are logged in)
 * and the copyright line.
 */
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { TicketMark } from './TicketMark';

const linkClass = 'text-ink-soft transition hover:text-cobalt';

export function Footer() {
  const { user } = useAuth();

  return (
    <footer className="mt-24 border-t border-mist bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <TicketMark className="h-6 w-6" />
            <span className="font-display text-lg font-extrabold">EventByte</span>
          </div>
          <p className="mt-2 text-sm text-ink-soft">&copy; {new Date().getFullYear()} EventByte. Event ticket booking.</p>
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          {user ? (
            <>
              <li>
                <Link to="/events" className={linkClass}>
                  Events
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className={linkClass}>
                  My bookings
                </Link>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to="/login" className={linkClass}>
                  Log in
                </Link>
              </li>
              <li>
                <Link to="/register" className={linkClass}>
                  Sign up
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </footer>
  );
}