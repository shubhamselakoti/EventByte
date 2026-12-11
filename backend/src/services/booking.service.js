/**
 * Booking business logic.
 */
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const toPublicBooking = require('../utils/toPublicBooking');

/**
 * Book `tickets` seats on an event for a user.
 * Throws 404 for an unknown event, and 409 if the event has started
 * or does not have enough seats left.
 * NOTE: not yet safe against simultaneous bookings; the next test cycle drives that.
 */
async function bookTickets(userId, eventId, tickets) {
  const event = mongoose.isValidObjectId(eventId) ? await Event.findById(eventId) : null;
  if (!event) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  }
  if (event.date <= new Date()) {
    throw new AppError(409, 'EVENT_ALREADY_STARTED', 'This event has already started');
  }
  if (event.availableSeats < tickets) {
    throw new AppError(409, 'NOT_ENOUGH_SEATS', `Only ${event.availableSeats} seats are left`);
  }

  event.availableSeats -= tickets;
  await event.save();

  const booking = await Booking.create({
    user: userId,
    event: event._id,
    tickets,
    ticketPrice: event.ticketPrice, // price at the time of booking
    totalPrice: event.ticketPrice * tickets,
  });
  booking.event = event; // attach the event so its details can be returned
  return toPublicBooking(booking);
}

module.exports = { bookTickets };