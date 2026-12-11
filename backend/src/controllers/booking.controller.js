/**
 * Booking controller: translates HTTP requests into service calls
 * and service results into HTTP responses.
 */
const bookingService = require('../services/booking.service');

async function book(req, res) {
  const booking = await bookingService.bookTickets(req.user.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}

module.exports = { book };