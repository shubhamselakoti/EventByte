/**
 * Shown for any address the app does not know.
 */
import { Link } from 'react-router-dom';
import { Ticket } from '../components/Ticket';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <Ticket
        stubClassName="bg-stub md:w-44"
        stub={
          <div className="flex h-full items-center justify-center p-6">
            <p className="font-display text-6xl font-extrabold">404</p>
          </div>
        }
      >
        <div className="p-8 sm:p-10">
          <h1 className="text-3xl font-extrabold">Page not found</h1>
          <p className="mt-3 max-w-sm text-ink-soft">
            This ticket does not lead anywhere. The page you are looking for does not exist or has moved.
          </p>
          <Link
            to="/events"
            className="mt-6 inline-flex rounded-xl bg-cobalt px-5 py-3 font-semibold text-white transition hover:bg-cobalt-deep"
          >
            Back to events
          </Link>
        </div>
      </Ticket>
    </div>
  );
}