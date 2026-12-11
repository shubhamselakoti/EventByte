/**
 * Shared request helpers for booking tests.
 */
const request = require('supertest');
const app = require('../../src/app');
const { createAdminAndLogin } = require('./auth');
const { createEvent } = require('./events');

/** POST /api/events/:id/book with `body` (e.g. { tickets: 2 }) as the holder of `token`. */
function bookTickets(token, eventId, body) {
  const req = request(app).post(`/api/events/${eventId}/book`).send(body);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

/**
 * Create an admin and one event through the API; `overrides` adjusts the event.
 * Returns { adminToken, event }.
 */
async function setUpEvent(overrides = {}) {
  const { token: adminToken } = await createAdminAndLogin();
  const res = await createEvent(adminToken, overrides);
  return { adminToken, event: res.body.event };
}

/** POST /api/bookings/:id/cancel as the holder of `token`. */
function cancelBooking(token, bookingId) {
  const req = request(app).post(`/api/bookings/${bookingId}/cancel`);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

module.exports = { bookTickets, setUpEvent, cancelBooking };