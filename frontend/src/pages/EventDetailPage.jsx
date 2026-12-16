/**
 * One event in full, with the booking panel on the ticket's stub: choose how many tickets,
 * see the total, and book. Events that are sold out or have started show a disabled button
 * and the reason instead.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEvent } from '../hooks/useEvent';
import { eventsApi } from '../services/eventsApi';
import { Ticket } from '../components/Ticket';
import { SeatMeter } from '../components/SeatMeter';
import { QuantityStepper } from '../components/QuantityStepper';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingScreen } from '../components/LoadingScreen';
import { CATEGORY_LABELS } from '../utils/categories';
import { MAX_TICKETS_PER_USER } from '../utils/bookings';
import { describeAvailability, formatEventDateTime, formatPrice } from '../utils/format';

/** API error codes that mean the event's seats or start time changed under the user. */
const STALE_EVENT_CODES = ['NOT_ENOUGH_SEATS', 'EVENT_ALREADY_STARTED'];

/** Why a disabled booking button is disabled, and what its label says. */
const BLOCKED = {
  'sold-out': { button: 'Sold out', reason: 'There are no seats left for this event.' },
  started: { button: 'Already started', reason: 'This event has already started, so it can no longer be booked.' },
};

function Icon({ children }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-1 h-5 w-5 shrink-0 text-cobalt" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      {children}
    </svg>
  );
}

export function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoading, event, error, retry, refresh } = useEvent(id);

  const [requestedTickets, setRequestedTickets] = useState(1);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState(null);

  if (isLoading) {
    return <LoadingScreen label="Loading event…" />;
  }

  if (error) {
    if (error.code === 'EVENT_NOT_FOUND') {
      return (
        <div className="py-16 text-center">
          <h1 className="text-3xl font-extrabold">Event not found</h1>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">
            This event may have been removed, or the link may be wrong.
          </p>
          <Link
            to="/events"
            className="mt-6 inline-flex rounded-xl bg-cobalt px-5 py-3 font-semibold text-white transition hover:bg-cobalt-deep"
          >
            Browse events
          </Link>
        </div>
      );
    }
    return (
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
    );
  }

  const { status, label } = describeAvailability(event);
  const blocked = BLOCKED[status];
  // Never ask for more tickets than there are seats (even right after the seat count drops)
  // or than one person may hold
  const maxTickets = Math.min(event.availableSeats, MAX_TICKETS_PER_USER);
  const tickets = Math.min(requestedTickets, Math.max(1, maxTickets));

  const handleBook = async () => {
    setBookingError(null);
    setIsBooking(true);
    try {
      const booking = await eventsApi.book(event.id, tickets);
      navigate('/booking-confirmed', { state: { booking } });
    } catch (bookingFailure) {
      setBookingError(bookingFailure);
      setIsBooking(false);
      if (STALE_EVENT_CODES.includes(bookingFailure.code)) refresh();
    }
  };

  const bookingPanel = (
    <div className="flex h-full flex-col gap-6 p-8">
      <div>
        <p className="font-display text-2xl font-bold">Your tickets</p>
        <p className="mt-1 text-ink/80">
          {event.ticketPrice === 0 ? 'Free' : `${formatPrice(event.ticketPrice)} each`}
        </p>
      </div>

      {!blocked && (
        <QuantityStepper
          label="Tickets"
          value={tickets}
          max={maxTickets}
          onChange={setRequestedTickets}
          disabled={isBooking}
        />
      )}
      {!blocked && (
        <p className="-mt-3 text-sm text-ink/80">Up to {MAX_TICKETS_PER_USER} tickets per person for this event.</p>
      )}

    {!blocked && (
        <div className="flex items-baseline justify-between gap-4 border-t-2 border-dashed border-ink/25 pt-5">
          <p className="font-semibold">Total</p>
          <p data-testid="booking-total" className="font-display text-3xl font-extrabold">
            {formatPrice(event.ticketPrice * tickets)}
          </p>
        </div>
      )}

      <ErrorAlert message={bookingError?.message} />
      {bookingError?.code === 'TICKET_LIMIT_EXCEEDED' && (
        <Link to="/my-bookings" className="-mt-3 font-semibold text-cobalt underline-offset-4 hover:underline">
          See my bookings
        </Link>
      )}

      <div>
        <button
          type="button"
          disabled={Boolean(blocked) || isBooking}
          onClick={handleBook}
          className="w-full rounded-xl bg-cobalt px-5 py-3.5 text-lg font-semibold text-white transition hover:bg-cobalt-deep disabled:cursor-not-allowed disabled:bg-ink/60"
        >
          {blocked ? blocked.button : isBooking ? 'Booking…' : 'Book tickets'}
        </button>
        {blocked && <p className="mt-3 text-sm font-medium text-ink/80">{blocked.reason}</p>}
      </div>
    </div>
  );

  return (
    <div>
      <Link to="/events" className="inline-flex items-center gap-1.5 font-semibold text-cobalt underline-offset-4 hover:underline">
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4l-6 6 6 6" />
        </svg>
        All events
      </Link>

      <Ticket
        className="mt-6"
        stubClassName={`${blocked ? 'bg-mist' : 'bg-stub'} md:w-96`}
        stub={bookingPanel}
      >
        <div className="p-8 sm:p-12">
          <span className="inline-block rounded-full bg-cobalt/10 px-3 py-1 text-sm font-semibold text-cobalt">
            {CATEGORY_LABELS[event.category] ?? event.category}
          </span>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[0.98] sm:text-6xl">{event.name}</h1>

          <dl className="mt-8 space-y-4 text-lg">
            <div className="flex gap-3">
              <Icon>
                <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
                <path d="M3 8.5h14M7 2.5v3M13 2.5v3" />
              </Icon>
              <div>
                <dt className="sr-only">When</dt>
                <dd>{formatEventDateTime(event.date)}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Icon>
                <path d="M10 18s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
                <circle cx="10" cy="8" r="2.2" />
              </Icon>
              <div>
                <dt className="sr-only">Where</dt>
                <dd>{event.venue}</dd>
              </div>
            </div>
          </dl>

          <div className="mt-8 flex items-center gap-3">
            <SeatMeter availableSeats={event.availableSeats} totalSeats={event.totalSeats} />
            <p className="font-semibold text-ink-soft">{label}</p>
          </div>
        </div>
      </Ticket>
    </div>
  );
}