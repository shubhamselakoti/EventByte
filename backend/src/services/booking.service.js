/**
 * Booking business logic.
 */
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const TicketTally = require('../models/TicketTally');
const AppError = require('../utils/AppError');
const { eventNotFound } = require('../utils/errors');
const { isDuplicateKeyError } = require('../utils/mongoErrors');
const { MAX_TICKETS_PER_USER } = require('../config/bookingRules');
const toPublicBooking = require('../utils/toPublicBooking');

/** The error for a booking that would give the user more than the allowed tickets for an event. */
function ticketLimitExceeded(held) {
  const rule = `You can book at most ${MAX_TICKETS_PER_USER} tickets per event`;
  const message =
    held >= MAX_TICKETS_PER_USER
      ? `${rule}, and you already have ${held}.`
      : `${rule}. You already have ${held}, so you can book ${MAX_TICKETS_PER_USER - held} more.`;
  return new AppError(409, 'TICKET_LIMIT_EXCEEDED', message);
}

/** The total tickets in a user's confirmed bookings for an event. */
async function confirmedTicketsHeld(userId, eventId) {
  const [result] = await Booking.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        event: new mongoose.Types.ObjectId(eventId),
        status: 'confirmed',
      },
    },
    { $group: { _id: null, tickets: { $sum: '$tickets' } } },
  ]);
  return result ? result.tickets : 0;
}

/** Add `tickets` to an existing tally, only if the total stays within the limit. Null if it would not. */
function addToTally(userId, eventId, tickets) {
  return TicketTally.findOneAndUpdate(
    { user: userId, event: eventId, tickets: { $lte: MAX_TICKETS_PER_USER - tickets } },
    { $inc: { tickets } },
    { returnDocument: 'after' }
  );
}

/** The error for a refused claim, quoting how many tickets the user holds right now. */
async function limitFailure(userId, eventId) {
  const tally = await TicketTally.findOne({ user: userId, event: eventId });
  return ticketLimitExceeded(tally ? tally.tickets : 0);
}

/**
 * Atomically count `tickets` more towards this user's limit for the event, or throw 409.
 *
 * The check and the increment are ONE conditional update on the user's tally for the
 * event, so simultaneous requests can never together go past the limit. The first
 * booking under the tally starts it from the tickets the user already holds (bookings
 * made before the tally existed); if two first bookings race, the unique index lets
 * only one create it and the other retries as a plain conditional update.
 */
async function claimTicketAllowance(userId, eventId, tickets) {
  if (await addToTally(userId, eventId, tickets)) return;
  if (await TicketTally.exists({ user: userId, event: eventId })) {
    throw await limitFailure(userId, eventId);
  }

  const held = await confirmedTicketsHeld(userId, eventId);
  if (held + tickets > MAX_TICKETS_PER_USER) {
    throw ticketLimitExceeded(held);
  }
  try {
    await TicketTally.create({ user: userId, event: eventId, tickets: held + tickets });
    return;
  } catch (err) {
    if (!isDuplicateKeyError(err)) throw err;
  }

  // Another request created the tally a moment ago: claim against it instead
  if (await addToTally(userId, eventId, tickets)) return;
  throw await limitFailure(userId, eventId);
}

/** Give `tickets` back to the user's allowance for the event (never below zero). */
function releaseTicketAllowance(userId, eventId, tickets) {
  return TicketTally.updateOne(
    { user: userId, event: eventId, tickets: { $gte: tickets } },
    { $inc: { tickets: -tickets } }
  );
}

/**
 * Explain why seats could not be reserved, by looking at the event as it is now.
 * Only called after the atomic reservation has already failed.
 */
async function reservationFailure(eventId, tickets, now) {
  const event = await Event.findById(eventId);
  if (!event) {
    return eventNotFound();
  }
  if (event.date <= now) {
    return new AppError(409, 'EVENT_ALREADY_STARTED', 'This event has already started');
  }
  return new AppError(
    409,
    'NOT_ENOUGH_SEATS',
    `Cannot book ${tickets} tickets: only ${event.availableSeats} seats are left`
  );
}

/**
 * Atomically take `tickets` seats from an upcoming event and return the updated event.
 *
 * The filter and the decrement run as ONE operation inside MongoDB:
 * "if the event has not started and has at least `tickets` seats, subtract them".
 * Two simultaneous requests can never both see the same free seats, so the
 * event can never be oversold. A single-document update is atomic on any
 * MongoDB deployment, so no replica set or transaction is needed.
 */
async function reserveSeats(eventId, tickets) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw eventNotFound();
  }

  const now = new Date();
  const event = await Event.findOneAndUpdate(
    { _id: eventId, date: { $gt: now }, availableSeats: { $gte: tickets } },
    { $inc: { availableSeats: -tickets } },
    { returnDocument: 'after' }
  );
  if (!event) {
    throw await reservationFailure(eventId, tickets, now);
  }
  return event;
}

/**
 * Book `tickets` seats on an event for a user.
 * Throws 404 for an unknown event, and 409 if the user would hold more than
 * MAX_TICKETS_PER_USER tickets for it, the event has started, or it does not
 * have enough seats left.
 */
async function bookTickets(userId, eventId, tickets) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw eventNotFound();
  }

  // Claim the user's allowance first, so a request over the limit never holds seats
  // that someone else could have booked
  await claimTicketAllowance(userId, eventId, tickets);
  let event;
  try {
    event = await reserveSeats(eventId, tickets);
  } catch (err) {
    await releaseTicketAllowance(userId, eventId, tickets);
    throw err;
  }

  try {
    const booking = await Booking.create({
      user: userId,
      event: event._id,
      tickets,
      ticketPrice: event.ticketPrice, // price at the time of booking
      totalPrice: event.ticketPrice * tickets,
    });
    booking.event = event; // attach the event so its details can be returned
    return toPublicBooking(booking);
  } catch (err) {
    // The seats were taken but the booking was not saved: give the seats and the allowance back
    await Event.updateOne({ _id: event._id }, { $inc: { availableSeats: tickets } });
    await releaseTicketAllowance(userId, event._id, tickets);
    throw err;
  }
}

/** List a user's bookings (including cancelled ones), newest first. */
async function listUserBookings(userId) {
  const bookings = await Booking.find({ user: userId })
    .sort({ bookedAt: -1, _id: -1 }) // _id breaks ties between bookings made in the same millisecond
    .populate('event');
  return bookings.map(toPublicBooking);
}

/** The error for cancelling a booking that is no longer confirmed. */
function bookingAlreadyCancelled() {
  return new AppError(409, 'BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled');
}

/**
 * Cancel a booking and return its tickets to the event's available seats.
 * Throws 404 unless the booking exists AND belongs to this user, and 409 if it
 * is already cancelled or its event has started.
 */
async function cancelBooking(userId, bookingId) {
  // Looking up by owner too makes other people's bookings indistinguishable from missing ones
  const booking = mongoose.isValidObjectId(bookingId)
    ? await Booking.findOne({ _id: bookingId, user: userId }).populate('event')
    : null;
  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  }
  if (booking.status === 'cancelled') {
    throw bookingAlreadyCancelled();
  }
  if (booking.event.date <= new Date()) {
    throw new AppError(409, 'EVENT_ALREADY_STARTED', 'This event has already started');
  }

  // Claim the cancellation atomically: "mark cancelled only if still confirmed".
  // Of several simultaneous requests exactly one matches, so the seats are returned once.
  const claimed = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled' },
    { returnDocument: 'after' }
  );
  if (!claimed) {
    throw bookingAlreadyCancelled();
  }

  // Return the tickets to the user's allowance and the seats to the event
  let allowanceReleased = false;
  try {
    await releaseTicketAllowance(userId, booking.event._id, booking.tickets);
    allowanceReleased = true;
    await Event.updateOne({ _id: booking.event._id }, { $inc: { availableSeats: booking.tickets } });
  } catch (err) {
    // Something could not be returned: undo the cancellation so the user can simply retry
    if (allowanceReleased) {
      await TicketTally.updateOne(
        { user: userId, event: booking.event._id },
        { $inc: { tickets: booking.tickets } }
      );
    }
    await Booking.updateOne({ _id: booking._id }, { status: 'confirmed' });
    throw err;
  }

  booking.status = claimed.status;
  return toPublicBooking(booking);
}

module.exports = { bookTickets, listUserBookings, cancelBooking };