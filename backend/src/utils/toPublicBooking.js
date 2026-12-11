/**
 * Convert a booking document (with its event populated) into the shape we send to clients.
 * Only the event details a booking list needs are included. `event` is null when the
 * event has since been deleted (only possible once the booking was cancelled).
 */
function toPublicBooking(booking) {
  const { event } = booking;
  return {
    id: booking._id.toString(),
    event: event
      ? {
          id: event._id.toString(),
          eventCode: event.eventCode,
          name: event.name,
          venue: event.venue,
          date: event.date.toISOString(),
        }
      : null,
    tickets: booking.tickets,
    ticketPrice: booking.ticketPrice,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
  };
}

module.exports = toPublicBooking;