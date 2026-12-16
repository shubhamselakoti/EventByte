/**
 * Small rules and labels about bookings.
 */

/**
 * Whether the user can still cancel this booking: it must be confirmed, and its event must
 * still exist and not have started. (The API enforces the same rules.)
 */
export function canCancel(booking, now = new Date()) {
  return booking.status === 'confirmed' && Boolean(booking.event) && new Date(booking.event.date) > now;
}

/** A short reference people can quote: the last 8 characters of the booking id, in capitals. */
export function bookingReference(bookingId) {
  return bookingId.slice(-8).toUpperCase();
}
/** The most tickets one person may hold for one event, across all their bookings. (The API enforces it.) */
export const MAX_TICKETS_PER_USER = 5;
