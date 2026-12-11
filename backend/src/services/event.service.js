/**
 * Event business logic.
 */
const Event = require('../models/Event');
const toPublicEvent = require('../utils/toPublicEvent');

/** Create an event. Every seat is available until tickets are booked. */
async function createEvent({ eventCode, name, venue, category, date, ticketPrice, totalSeats }) {
  const event = await Event.create({
    eventCode,
    name,
    venue,
    category,
    date,
    ticketPrice,
    totalSeats,
    availableSeats: totalSeats,
  });
  return toPublicEvent(event);
}

module.exports = { createEvent };