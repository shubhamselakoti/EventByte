/**
 * The admin's event list: every event, past ones included, with the actions an admin needs
 * on each: edit, add seats, delete. Deleting asks for confirmation first. (The API refuses all
 * of these for anyone who is not an admin, so this page only makes them convenient.)
 */
import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useEventSearch } from '../hooks/useEventSearch';
import { eventsApi } from '../services/eventsApi';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingScreen } from '../components/LoadingScreen';
import { Pagination } from '../components/Pagination';
import { describeAvailability, formatEventDateTime, formatPrice } from '../utils/format';
import { isPositiveWholeNumber } from '../utils/eventForm';

const PAGE_SIZE = 10;
const SEATS_ERROR = 'Enter a whole number of seats, at least 1';

/** How an event's state is labelled in the table. */
const STATUS_BADGES = {
  available: { label: 'On sale', className: 'bg-go/10 text-go' },
  low: { label: 'On sale', className: 'bg-go/10 text-go' },
  'sold-out': { label: 'Sold out', className: 'bg-alert/10 text-alert' },
  started: { label: 'Ended', className: 'bg-ink/10 text-ink-soft' },
};

/** A cell: a plain block on small screens, a normal table cell on wide ones. */
const cellClass = 'block lg:table-cell lg:px-5 lg:py-4';
/** On small screens, show the column's name (from data-label) beside its value. */
const labelClass =
  'flex items-baseline justify-between gap-4 before:text-sm before:font-semibold before:text-ink-soft before:content-[attr(data-label)] lg:before:hidden';

const actionClass =
  'rounded-lg px-2.5 py-1.5 text-sm font-semibold text-cobalt transition hover:bg-cobalt/10';

export function AdminDashboardPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);

  const { isLoading, events, pagination, error, retry } = useEventSearch({
    includePast: true,
    page,
    limit: PAGE_SIZE,
  });

  // Events changed on this page (seats added), kept by id so they replace the loaded copy
  const [updates, setUpdates] = useState({});
  const [notice, setNotice] = useState(location.state?.notice ?? '');

  const [pendingDelete, setPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [seatsTarget, setSeatsTarget] = useState(null);
  const [seatsText, setSeatsText] = useState('');
  const [isAddingSeats, setIsAddingSeats] = useState(false);
  const [seatsError, setSeatsError] = useState('');

  const closeDelete = () => {
    setPendingDelete(null);
    setDeleteError('');
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await eventsApi.remove(pendingDelete.id);
      setNotice('Event deleted.');
      setPendingDelete(null);
      retry(); // reload the list so the page numbers and count are right
    } catch (failure) {
      setDeleteError(failure.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const openAddSeats = (event) => {
    setSeatsTarget(event);
    setSeatsText('');
    setSeatsError('');
  };

  const closeAddSeats = () => {
    setSeatsTarget(null);
    setSeatsError('');
  };

  const confirmAddSeats = async () => {
    if (!isPositiveWholeNumber(seatsText)) {
      setSeatsError(SEATS_ERROR);
      return;
    }
    const seats = Number(seatsText);
    setIsAddingSeats(true);
    setSeatsError('');
    try {
      const updated = await eventsApi.addSeats(seatsTarget.id, seats);
      setUpdates((current) => ({ ...current, [updated.id]: updated }));
      setNotice(`Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to ${seatsTarget.name}.`);
      setSeatsTarget(null);
    } catch (failure) {
      setSeatsError(failure.message);
    } finally {
      setIsAddingSeats(false);
    }
  };

  const shown = events?.map((event) => updates[event.id] ?? event);

  return (
    <section>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
          {pagination && pagination.total > 0 && (
            <p className="mt-2 text-lg text-ink-soft">
              {pagination.total} {pagination.total === 1 ? 'event' : 'events'}
            </p>
          )}
        </div>
        <Link
          to="/admin/events/new"
          className="inline-flex rounded-xl bg-cobalt px-5 py-3 font-semibold text-white transition hover:bg-cobalt-deep"
        >
          Create event
        </Link>
      </header>

      {notice && (
        <p role="status" className="mb-6 rounded-xl border-2 border-go/30 bg-go/5 px-4 py-3 font-medium text-go">
          {notice}
        </p>
      )}

      {isLoading && <LoadingScreen label="Loading events…" />}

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
          <h2 className="text-2xl font-bold">No events yet</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-soft">Create the first event so people can start booking.</p>
          <Link
            to="/admin/events/new"
            className="mt-6 inline-flex rounded-xl bg-cobalt px-5 py-2.5 font-semibold text-white transition hover:bg-cobalt-deep"
          >
            Create event
          </Link>
        </div>
      )}

      {!isLoading && !error && shown.length > 0 && (
        <>
          {/*
            One table in the markup. On wide screens it is a normal table; on small screens each row
            becomes a stacked card with every column labelled, so nothing is hidden off to the side.
            The roles keep it a table for screen readers even while it is drawn as cards.
          */}
          <div className="rounded-3xl bg-white shadow-[0_1px_0_rgb(20_20_43/0.06),0_18px_40px_-28px_rgb(20_20_43/0.35)] lg:overflow-hidden">
            <table role="table" className="block w-full text-left lg:table">
              <caption className="sr-only">All events, with their price, seats and status</caption>
              <thead role="rowgroup" className="sr-only lg:not-sr-only lg:table-header-group">
                <tr role="row" className="lg:table-row">
                  {['Event', 'When', 'Price', 'Seats', 'Status', 'Actions'].map((heading) => (
                    <th key={heading} role="columnheader" scope="col" className="px-5 py-4 text-sm font-semibold text-ink-soft lg:border-b-2 lg:border-dashed lg:border-mist">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup" className="block lg:table-row-group">
                {shown.map((event) => {
                  const badge = STATUS_BADGES[describeAvailability(event).status];
                  return (
                    <tr key={event.id} role="row" className="block space-y-1 border-b-2 border-dashed border-mist px-5 py-5 last:border-0 lg:table-row lg:space-y-0 lg:border-b lg:border-solid lg:border-mist lg:p-0">
                      <td role="cell" className={`${cellClass} pb-2`}>
                        <div>
                          <p className="text-lg font-bold lg:text-base">{event.name}</p>
                          <p className="text-sm text-ink-soft">{event.eventCode}</p>
                          <p className="text-sm text-ink-soft">{event.venue}</p>
                        </div>
                      </td>
                      <td role="cell" data-label="When" className={`${cellClass} ${labelClass} text-ink-soft`}>
                        {formatEventDateTime(event.date)}
                      </td>
                      <td role="cell" data-label="Price" className={`${cellClass} ${labelClass} font-semibold`}>
                        {formatPrice(event.ticketPrice)}
                      </td>
                      <td role="cell" data-label="Seats" className={`${cellClass} ${labelClass} text-ink-soft`}>
                        {`${event.availableSeats} of ${event.totalSeats} left`}
                      </td>
                      <td role="cell" data-label="Status" className={`${cellClass} ${labelClass}`}>
                        <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td role="cell" className={`${cellClass} pt-2`}>
                        <div className="flex flex-wrap gap-1">
                          <Link to={`/admin/events/${event.id}/edit`} aria-label={`Edit ${event.name}`} className={actionClass}>
                            Edit
                          </Link>
                          <button
                            type="button"
                            aria-label={`Add seats to ${event.name}`}
                            className={actionClass}
                            onClick={() => openAddSeats(event)}
                          >
                            Add seats
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${event.name}`}
                            className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-alert transition hover:bg-alert/10"
                            onClick={() => setPendingDelete(event)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={(next) => setSearchParams(next > 1 ? { page: String(next) } : {})}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this event?"
        confirmLabel="Yes, delete event"
        cancelLabel="Keep event"
        busy={isDeleting}
        busyLabel="Deleting…"
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      >
        {pendingDelete && (
          <p>
            You are about to delete <strong>{pendingDelete.name}</strong>. This cannot be undone. Events that still
            have confirmed bookings cannot be deleted.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(seatsTarget)}
        title={seatsTarget ? `Add seats to ${seatsTarget.name}` : ''}
        confirmLabel="Add seats"
        cancelLabel="Cancel"
        busy={isAddingSeats}
        busyLabel="Adding…"
        tone="primary"
        error={seatsError}
        onConfirm={confirmAddSeats}
        onCancel={closeAddSeats}
      >
        {seatsTarget && (
          <div className="space-y-4">
            <p>
              Now {seatsTarget.availableSeats} of {seatsTarget.totalSeats} seats are available. Seats that are
              already booked stay booked.
            </p>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-ink">Seats to add</span>
              <input
                data-autofocus
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={seatsText}
                onChange={(changeEvent) => setSeatsText(changeEvent.target.value)}
                className="block h-12 w-full rounded-xl border-2 border-mist bg-white px-4 text-ink outline-none transition focus:border-cobalt focus:ring-4 focus:ring-cobalt/20"
              />
            </label>
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
}