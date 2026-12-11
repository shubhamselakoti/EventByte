/**
 * Booking business logic.
 */
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const toPublicBooking = require('../utils/toPublicBooking');

/**
 * Book `tickets` seats on an event for a user.
 * NOTE: business rules and concurrency safety are added by the next test cycles.
 */
async function bookTickets(userId, eventId, tickets) {
  const event = await Event.findById(eventId);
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