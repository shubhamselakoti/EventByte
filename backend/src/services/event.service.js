/**
 * Event business logic.
 */
const mongoose = require('mongoose');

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

/** Escape characters that have special meaning in a regular expression, so text matches literally. */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Search upcoming events. Every filter is optional and they combine with AND.
 * Text filters match partially and ignore letter case; ranges are inclusive.
 */
async function searchEvents({ name, venue, category, dateFrom, dateTo, minPrice, maxPrice, page, limit }) {
  const filter = { date: { $gt: new Date() } }; // never show events that have started
  if (dateFrom) filter.date.$gte = dateFrom;
  if (dateTo) filter.date.$lte = dateTo;
  if (name) filter.name = { $regex: escapeRegex(name), $options: 'i' };
  if (venue) filter.venue = { $regex: escapeRegex(venue), $options: 'i' };
  if (category) filter.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (minPrice !== undefined) filter.ticketPrice.$gte = minPrice;
    if (maxPrice !== undefined) filter.ticketPrice.$lte = maxPrice;
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  return {
    events: events.map(toPublicEvent),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

/**
 * Update an event's details and return the updated event.
 * Throws 404 if no event has this id, and 409 if the new code belongs to another event.
 */
async function updateEvent(id, changes) {
  // A malformed id cannot match any event, so treat it as "not found"
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }

  try {
    const event = await Event.findByIdAndUpdate(id, changes, { returnDocument: 'after', runValidators: true });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }
    return toPublicEvent(event);
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      throw new AppError(409, 'EVENT_CODE_ALREADY_EXISTS', `Event code ${changes.eventCode} is already in use`);
    }
    throw err;
  }
}

/** Delete an event. Throws 404 if no event has this id. */
async function deleteEvent(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }

  const event = await Event.findByIdAndDelete(id);
  if (!event) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }
}

/**
 * Add seats to an event, raising both total and available seats.
 * Uses MongoDB's atomic $inc, so simultaneous additions are all counted
 * (a read-then-write would let one addition overwrite another).
 * Throws 404 if no event has this id.
 */
async function addSeats(id, seats) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }

  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { totalSeats: seats, availableSeats: seats } },
    { returnDocument: 'after' }
  );
  if (!event) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }
  return toPublicEvent(event);
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};