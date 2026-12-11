/**
 * Turning raw event data (prices, ISO dates, seat counts) into text people read.
 */

/** The currency shown for prices. Change it with VITE_CURRENCY in .env (default: Indian rupees). */
const CURRENCY = import.meta.env.VITE_CURRENCY ?? 'INR';
const LOCALE = 'en-IN';
const DATE_LOCALE = 'en-GB';

/** Seats at or below this count (or share of the venue) are described as running low. */
const LOW_SEATS_COUNT = 5;
const LOW_SEATS_SHARE = 0.1;

/** "₹1,500", "₹1,500.50", or "Free" for a price of zero. */
export function formatPrice(amount) {
  if (amount === 0) return 'Free';
  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** The pieces shown on a ticket stub: { weekday: 'Sun', day: '14', month: 'Mar' }. */
export function formatEventDay(isoDate, timeZone) {
  const part = (options) =>
    new Intl.DateTimeFormat(DATE_LOCALE, { timeZone, ...options }).format(new Date(isoDate));
  return {
    weekday: part({ weekday: 'short' }),
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }),
  };
}

/** "2:00 pm" in the viewer's time zone (or the one given). */
export function formatEventTime(isoDate, timeZone) {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
}

/** "Sun, 14 Mar 2027, 2:00 pm" in the viewer's time zone (or the one given). */
export function formatEventDateTime(isoDate, timeZone) {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
}

/**
 * Whether an event can be booked, and the words to describe it.
 * status is 'started', 'sold-out', 'low' (few seats left) or 'available'.
 * `now` can be passed in so the result is predictable in tests.
 */
export function describeAvailability(event, now = new Date()) {
  const { date, totalSeats, availableSeats } = event;

  if (new Date(date) <= now) {
    return { status: 'started', label: 'Already started' };
  }
  if (availableSeats <= 0) {
    return { status: 'sold-out', label: 'Sold out' };
  }

  const noun = availableSeats === 1 ? 'seat' : 'seats';
  const isLow = availableSeats <= LOW_SEATS_COUNT || availableSeats / totalSeats <= LOW_SEATS_SHARE;
  return isLow
    ? { status: 'low', label: `Only ${availableSeats} ${noun} left` }
    : { status: 'available', label: `${availableSeats} ${noun} left` };
}