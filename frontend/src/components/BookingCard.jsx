/**
 * One of the user's bookings, drawn as a ticket: the event on the main part, and the tickets,
 * total, reference and the cancel button on the stub. The stub is yellow while the booking is
 * live and turns grey once it is cancelled or can no longer be cancelled.
 */
import { Link } from 'react-router-dom';
import { Ticket } from './Ticket';
import { bookingReference, canCancel } from '../utils/bookings';
import { formatEventDateTime, formatPrice } from '../utils/format';

const STATUS_BADGE = {
  confirmed: { label: 'Confirmed', className: 'bg-go/10 text-go' },
  cancelled: { label: 'Cancelled', className: 'bg-ink/10 text-ink-soft' },
};

export function BookingCard({ booking, onCancel, now = new Date() }) {
  const { event, tickets, totalPrice, status } = booking;
  const cancellable = canCancel(booking, now);
  const hasStarted = status === 'confirmed' && event && new Date(event.date) <= now;
  const badge = STATUS_BADGE[status];

  return (
    <Ticket
      stubClassName={`${cancellable ? 'bg-stub' : 'bg-mist'} md:w-72`}
      stub={
        <div className="flex h-full flex-col justify-between gap-5 p-6">
          <div>
            <p className="text-lg font-semibold">{tickets === 1 ? '1 ticket' : `${tickets} tickets`}</p>
            <p className="font-display text-3xl font-extrabold">{formatPrice(totalPrice)}</p>
            <p className="mt-2 text-sm text-ink/80">
              Reference <span className="font-bold tracking-wide">{bookingReference(booking.id)}</span>
            </p>
          </div>

          {cancellable && (
            <button
              type="button"
              onClick={() => onCancel(booking)}
              className="rounded-xl border-2 border-ink/80 px-4 py-2.5 font-semibold text-ink transition hover:bg-ink hover:text-white"
            >
              Cancel booking
            </button>
          )}
          {hasStarted && (
            <p className="text-sm font-medium text-ink/80">
              This event has started, so the booking can no longer be cancelled.
            </p>
          )}
        </div>
      }
    >
      <div className="p-6 sm:p-8">
        <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${badge.className}`}>
          {badge.label}
        </span>
        <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
          {event ? (
            <Link to={`/events/${event.id}`} className="transition hover:text-cobalt">
              {event.name}
            </Link>
          ) : (
            'This event has been removed'
          )}
        </h3>
        {event && (
          <div className="mt-2 space-y-1 text-ink-soft">
            <p>{event.venue}</p>
            <p>{formatEventDateTime(event.date)}</p>
          </div>
        )}
      </div>
    </Ticket>
  );
}
