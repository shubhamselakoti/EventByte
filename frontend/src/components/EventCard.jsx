/**
 * One event in the listing, drawn as a ticket: the name and venue on the main part, and the
 * date, price and seats left on the stub. The whole ticket is clickable (through the name link).
 */
import { Link } from 'react-router-dom';
import { Ticket } from './Ticket';
import { SeatMeter } from './SeatMeter';
import { CATEGORY_LABELS } from '../utils/categories';
import {
  describeAvailability,
  formatEventDay,
  formatEventTime,
  formatPrice,
} from '../utils/format';

/** Text colour for the availability message. */
const AVAILABILITY_TEXT = {
  available: 'text-go',
  low: 'text-alert',
  'sold-out': 'text-ink-soft',
  started: 'text-ink-soft',
};

function PinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M10 18s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
      <circle cx="10" cy="8" r="2.2" />
    </svg>
  );
}

export function EventCard({ event, now = new Date() }) {
  const { status, label } = describeAvailability(event, now);
  const { weekday, day, month } = formatEventDay(event.date);
  const isBookable = status === 'available' || status === 'low';

  return (
    <article className="h-full">
      <Ticket
        layout="stacked"
        className="h-full transition-shadow hover:shadow-[0_1px_0_rgb(20_20_43/0.06),0_24px_44px_-22px_rgb(58_63_224/0.55)]"
        stubClassName={isBookable ? 'bg-stub' : 'bg-mist'}
        stub={
          <div className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="text-center leading-none">
                  <p className="text-sm font-semibold">{weekday}</p>
                  <p className="font-display text-4xl font-extrabold">{day}</p>
                  <p className="text-sm font-semibold">{month}</p>
                </div>
                <p className="text-sm font-medium">{formatEventTime(event.date)}</p>
              </div>
              <p className="font-display text-2xl font-extrabold">{formatPrice(event.ticketPrice)}</p>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <SeatMeter availableSeats={event.availableSeats} totalSeats={event.totalSeats} />
              <p className={`text-sm font-semibold ${AVAILABILITY_TEXT[status]}`}>{label}</p>
            </div>
          </div>
        }
      >
        <div className="p-6">
          <span className="inline-block rounded-full bg-cobalt/10 px-3 py-1 text-sm font-semibold text-cobalt">
            {CATEGORY_LABELS[event.category] ?? event.category}
          </span>
          <h3 className="mt-3 text-2xl font-extrabold leading-tight">
            {/* The link's ::after covers the whole ticket, making all of it clickable */}
            <Link to={`/events/${event.id}`} className="after:absolute after:inset-0 after:rounded-3xl">
              {event.name}
            </Link>
          </h3>
          <p className="mt-2 flex items-center gap-1.5 text-ink-soft">
            <PinIcon />
            <span>{event.venue}</span>
          </p>
        </div>
      </Ticket>
    </article>
  );
}