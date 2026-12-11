/**
 * Event business logic.
 */
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const toPublicEvent = require('../utils/toPublicEvent');

/** MongoDB's error code when an insert violates a unique index. */
const MONGO_DUPLICATE_KEY_ERROR = 11000;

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
    if (err.code === MONGO_DUPLICATE_KEY_ERROR) {
      throw new AppError(409, 'EVENT_CODE_ALREADY_EXISTS', `Event code ${eventCode} is already in use`);
    }
    throw err;
  }
}

module.exports = { createEvent };