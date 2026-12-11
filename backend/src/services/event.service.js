/**
 * Event business logic.
 */
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const { isDuplicateKeyError } = require('../utils/mongoErrors');
const toPublicEvent = require('../utils/toPublicEvent');



/**
 * Create an event. Every seat is available until tickets are booked.
 * Throws a 409 AppError if the event code is already in use.
 */
async function createEvent({ eventCode, name, venue, category, date, ticketPrice, totalSeats }) {
  try {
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
  } catch (err) {
    // The unique index on eventCode is the source of truth, so this is race-free
    if (isDuplicateKeyError(err)) {
      throw new AppError(409, 'EVENT_CODE_ALREADY_EXISTS', `Event code ${eventCode} is already in use`);
    }
    throw err;
  }
}
/** List events that have not started yet, soonest first. */
async function listUpcomingEvents() {
  const events = await Event.find({ date: { $gt: new Date() } }).sort({ date: 1 });
  return events.map(toPublicEvent);
}

module.exports = { createEvent, listUpcomingEvents };