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

/**
 * Cancel a booking and return its tickets to the event's available seats.
 * NOTE: business rules and concurrency safety are added by the next test cycles.
 */
async function cancelBooking(userId, bookingId) {
  const booking = await Booking.findById(bookingId).populate('event');
  booking.status = 'cancelled';
  await booking.save();
  await Event.updateOne({ _id: booking.event._id }, { $inc: { availableSeats: booking.tickets } });
  return toPublicBooking(booking);
}

module.exports = { bookTickets, listUserBookings, cancelBooking };