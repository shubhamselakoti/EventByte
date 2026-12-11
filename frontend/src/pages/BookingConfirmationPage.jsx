/**
 * Shown right after a successful booking. The booking arrives in the navigation state, which the
 * browser keeps in its history, so a refresh still shows the confirmation. A visitor who reaches
 * this address fresh (typing it, a bookmark) has no booking to show and is sent to My bookings,
 * where every booking is listed.
 */
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Ticket } from '../components/Ticket';
import { bookingReference } from '../utils/bookings';
import { formatEventDateTime, formatPrice } from '../utils/format';

export function BookingConfirmationPage() {
  const location = useLocation();
  const booking = location.state?.booking;

  if (!booking) {
    return <Navigate to="/my-bookings" replace />;
  }

  const { event, tickets, totalPrice } = booking;

  return (
    <div className="mx-auto max-w-4xl">
      <Ticket
        stubClassName="bg-stub md:w-72"
        stub={
          <div className="flex h-full flex-col justify-between gap-8 p-8">
            <div>
              <p className="font-display text-2xl font-bold">Admit {tickets}</p>
              <p className="mt-4 text-sm font-semibold text-ink/80">Booking reference</p>
              <p className="font-display text-3xl font-extrabold tracking-wide">{bookingReference(booking.id)}</p>
            </div>
            <div
              aria-hidden="true"
              className="h-10 w-full rounded-sm opacity-80"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #14142b 0 2px, transparent 2px 4px, #14142b 4px 5px, transparent 5px 9px, #14142b 9px 12px, transparent 12px 14px)',
              }}
            />
          </div>
        }
      >
        <div className="p-8 sm:p-12">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-go text-white">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 10.5l4 4 8-9" />
            </svg>
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight sm:text-5xl">Booking confirmed</h1>
          <p className="mt-2 text-lg text-ink-soft">Your seats are saved. See you there.</p>

          <div className="mt-8 border-t-2 border-dashed border-mist pt-6">
            <p className="font-display text-2xl font-extrabold">{event.name}</p>
            <p className="mt-1 text-ink-soft">{event.venue}</p>
            <p className="mt-1 text-ink-soft">{formatEventDateTime(event.date)}</p>

            <div className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-2">
              <p className="text-lg font-semibold">{tickets === 1 ? '1 ticket' : `${tickets} tickets`}</p>
              <p className="font-display text-3xl font-extrabold">{formatPrice(totalPrice)}</p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/my-bookings"
              className="inline-flex justify-center rounded-xl bg-cobalt px-5 py-3 font-semibold text-white transition hover:bg-cobalt-deep"
            >
              View my bookings
            </Link>
            <Link
              to="/events"
              className="inline-flex justify-center rounded-xl border-2 border-ink/80 px-5 py-3 font-semibold text-ink transition hover:bg-ink hover:text-white"
            >
              Browse more events
            </Link>
          </div>
        </div>
      </Ticket>
    </div>
  );
}