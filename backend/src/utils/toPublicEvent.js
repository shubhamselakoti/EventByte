/**
 * Convert an event document into the shape we send to clients.
 * Dates are sent as ISO 8601 strings, which every client can parse.
 */
function toPublicEvent(event) {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    date: event.date.toISOString(),
    ticketPrice: event.ticketPrice,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
  };
}

module.exports = toPublicEvent;