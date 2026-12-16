/**
 * Booking rules shared by validation and the booking service.
 */

/** The most tickets one user may hold for one event, across all their confirmed bookings. */
const MAX_TICKETS_PER_USER = 5;

module.exports = { MAX_TICKETS_PER_USER };
