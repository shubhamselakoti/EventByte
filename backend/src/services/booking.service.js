/**
 * Booking business logic.
 */
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const { eventNotFound } = require('../utils/errors');
const toPublicBooking = require('../utils/toPublicBooking');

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
 * Throws 404 for an unknown event, and 409 if the event has started
 * or does not have enough seats left.
 */
async function bookTickets(userId, eventId, tickets) {
  const event = await reserveSeats(eventId, tickets);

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
    // The seats were taken but the booking was not saved: give the seats back
    await Event.updateOne({ _id: event._id }, { $inc: { availableSeats: tickets } });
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

    try {
    await Event.updateOne({ _id: booking.event._id }, { $inc: { availableSeats: booking.tickets } });
  } catch (err) {
    // The seats could not be returned: undo the cancellation so the user can simply retry
    await Booking.updateOne({ _id: booking._id }, { status: 'confirmed' });
    throw err;
  }

  booking.status = claimed.status;
  return toPublicBooking(booking);
}

module.exports = { bookTickets, listUserBookings, cancelBooking };