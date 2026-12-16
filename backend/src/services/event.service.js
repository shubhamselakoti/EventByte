/**
 * Event business logic.
 */
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const TicketTally = require('../models/TicketTally');
const AppError = require('../utils/AppError');
const { isDuplicateKeyError } = require('../utils/mongoErrors');
const { eventNotFound } = require('../utils/errors');
const toPublicEvent = require('../utils/toPublicEvent');

/** The error for an event code that another event already uses. */
function eventCodeTaken(eventCode) {
  return new AppError(409, 'EVENT_CODE_ALREADY_EXISTS', `Event code ${eventCode} is already in use`);
}

/**
 * Run `operation` on the event with this id and return what it found.
 * A malformed id cannot match any event, so it is treated as "not found" too.
 */
async function requireEvent(id, operation) {
  if (!mongoose.isValidObjectId(id)) {
    throw eventNotFound();
  }
  const event = await operation();
  if (!event) {
    throw eventNotFound();
  }
  return event;
}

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
      throw eventCodeTaken(eventCode);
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
 * Search upcoming events (or all events with includePast). Every filter is optional and they
 * combine with AND.
 * Text filters match partially and ignore letter case; ranges are inclusive.
 */
async function searchEvents({
  name,
  venue,
  category,
  dateFrom,
  dateTo,
  minPrice,
  maxPrice,
  includePast = false,
  page,
  limit,
}) {
  const filter = {};
  // Events that have started are hidden unless an admin asked to see them too
  const dateRange = includePast ? {} : { $gt: new Date() };
  if (dateFrom) dateRange.$gte = dateFrom;
  if (dateTo) dateRange.$lte = dateTo;
  if (Object.keys(dateRange).length > 0) filter.date = dateRange;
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

/** Fetch one event. Throws 404 if no event has this id. */
async function getEvent(id) {
  const event = await requireEvent(id, () => Event.findById(id));
  return toPublicEvent(event);
}

/**
 * Update an event's details and return the updated event.
 * Throws 404 if no event has this id, and 409 if the new code belongs to another event.
 */
async function updateEvent(id, changes) {
  try {
    const event = await requireEvent(id, () =>
      Event.findByIdAndUpdate(id, changes, { returnDocument: 'after', runValidators: true })
    );
    return toPublicEvent(event);
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      throw eventCodeTaken(changes.eventCode);
    }
    throw err;
  }
}

/**
 * Delete an event. Throws 404 if no event has this id, and 409 while anyone still
 * holds a confirmed booking for it. Cancelled bookings stay as history.
 */
async function deleteEvent(id) {
  await requireEvent(id, () => Event.findById(id));

  if (await Booking.exists({ event: id, status: 'confirmed' })) {
    throw new AppError(
      409,
      'EVENT_HAS_BOOKINGS',
      'This event has confirmed bookings and cannot be deleted. Cancel them first.'
    );
  }
  await Event.deleteOne({ _id: id });
  // With no confirmed bookings every tally is zero: they only described this event
  await TicketTally.deleteMany({ event: id });
}

/**
 * Add seats to an event, raising both total and available seats.
 * Uses MongoDB's atomic $inc, so simultaneous additions are all counted
 * (a read-then-write would let one addition overwrite another).
 * Throws 404 if no event has this id.
 */
async function addSeats(id, seats) {
  const event = await requireEvent(id, () =>
    Event.findByIdAndUpdate(
      id,
      { $inc: { totalSeats: seats, availableSeats: seats } },
      { returnDocument: 'after' }
    )
  );
  return toPublicEvent(event);
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addSeats,
};