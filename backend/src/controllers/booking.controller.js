/**
 * Booking controller: translates HTTP requests into service calls
 * and service results into HTTP responses.
 */
const bookingService = require('../services/booking.service');

async function book(req, res) {
  const booking = await bookingService.bookTickets(req.user.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}

async function listMine(req, res) {
  const bookings = await bookingService.listUserBookings(req.user.id);
  res.status(200).json({ bookings });
}

async function cancel(req, res) {
  const booking = await bookingService.cancelBooking(req.user.id, req.params.id);
  res.status(200).json({ booking });
}

module.exports = { book, listMine, cancel };