/**
 * The user's bookings, newest first. Confirmed bookings for events that have not started can be
 * cancelled, after a confirmation step, because cancelling cannot be undone.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBookings } from '../hooks/useBookings';
import { bookingsApi } from '../services/bookingsApi';
import { BookingCard } from '../components/BookingCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingScreen } from '../components/LoadingScreen';

export function MyBookingsPage() {
  const { isLoading, bookings, error, retry } = useBookings();

  // Bookings changed on this page (cancelled), kept by id so they replace the loaded copy
  const [updates, setUpdates] = useState({});
  const [pendingCancel, setPendingCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [notice, setNotice] = useState('');

  const closeDialog = () => {
    setPendingCancel(null);
    setCancelError('');
  };

  const confirmCancel = async () => {
    setIsCancelling(true);
    setCancelError('');
    try {
      const updated = await bookingsApi.cancel(pendingCancel.id);
      setUpdates((current) => ({ ...current, [updated.id]: updated }));
      setNotice('Booking cancelled. Your tickets have been released.');
      setPendingCancel(null);
    } catch (failure) {
      setCancelError(failure.message);
    } finally {
      setIsCancelling(false);
    }
  };

  const shown = bookings?.map((booking) => updates[booking.id] ?? booking);

  return (
    <section>
      <header className="mb-8">
        <h1 className="text-4xl font-extrabold sm:text-5xl">My bookings</h1>
        {shown && shown.length > 0 && (
          <p className="mt-2 text-lg text-ink-soft">
            {shown.length} {shown.length === 1 ? 'booking' : 'bookings'}
          </p>
        )}
      </header>

      {notice && (
        <p role="status" className="mb-6 rounded-xl border-2 border-go/30 bg-go/5 px-4 py-3 font-medium text-go">
          {notice}
        </p>
      )}

      {isLoading && <LoadingScreen label="Loading your bookings…" />}

      {!isLoading && error && (
        <div className="space-y-4">
          <ErrorAlert message={error.message} />
          <button
            type="button"
            onClick={retry}
            className="rounded-xl bg-cobalt px-5 py-2.5 font-semibold text-white transition hover:bg-cobalt-deep"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !error && shown.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-mist px-6 py-16 text-center">
          <h2 className="text-2xl font-bold">No bookings yet</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-soft">
            When you book an event, your tickets will appear here.
          </p>
          <Link
            to="/events"
            className="mt-6 inline-flex rounded-xl bg-cobalt px-5 py-2.5 font-semibold text-white transition hover:bg-cobalt-deep"
          >
            Browse events
          </Link>
        </div>
      )}

      {!isLoading && !error && shown.length > 0 && (
        <ul className="space-y-6">
          {shown.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} onCancel={setPendingCancel} />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title="Cancel this booking?"
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep booking"
        busy={isCancelling}
        busyLabel="Cancelling…"
        error={cancelError}
        onConfirm={confirmCancel}
        onCancel={closeDialog}
      >
        {pendingCancel && (
          <p>
            You are about to cancel {pendingCancel.tickets === 1 ? '1 ticket' : `${pendingCancel.tickets} tickets`} for{' '}
            <strong>{pendingCancel.event?.name}</strong>. Your seats go back on sale straight away, and this cannot
            be undone.
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}