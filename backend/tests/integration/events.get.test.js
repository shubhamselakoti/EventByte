/**
 * Integration tests for GET /api/events/:id: any logged-in user can open one event.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { daysFromNow } = require('../helpers/events');
const { setUpEvent } = require('../helpers/bookings');

useTestDatabase();

const UNKNOWN_ID = '507f1f77bcf86cd799439011'; // well-formed, but no such event

/** GET /api/events/:id as the holder of `token` (omit for an anonymous request). */
function getEvent(id, token) {
  const req = request(app).get(`/api/events/${id}`);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

describe('GET /api/events/:id', () => {
  it('returns the event to any logged-in user', async () => {
    const { event } = await setUpEvent({ name: 'Rock Night', ticketPrice: 1500, totalSeats: 80 });
    const { token } = await registerAndLogin();

    const res = await getEvent(event.id, token);

    expect(res.status).toBe(200);
    expect(res.body.event).toEqual(event);
  });

  it('still returns an event that has already started, so its page can say so', async () => {
    const { event } = await setUpEvent();
    await Event.findByIdAndUpdate(event.id, { date: daysFromNow(-1) });
    const { token } = await registerAndLogin();

    const res = await getEvent(event.id, token);

    expect(res.status).toBe(200);
    expect(new Date(res.body.event.date).getTime()).toBeLessThan(Date.now());
  });

  it.each([
    ['an unknown id', UNKNOWN_ID],
    ['a malformed id', 'not-an-id'],
  ])('returns 404 for %s', async (_description, id) => {
    const { token } = await registerAndLogin();

    const res = await getEvent(id, token);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('requires authentication', async () => {
    const { event } = await setUpEvent();

    const res = await getEvent(event.id);

    expect(res.status).toBe(401);
  });

  it('does not swallow the search route: /search is not treated as an event id', async () => {
    const { token } = await registerAndLogin();

    const res = await getEvent('search', token);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('events');
    expect(res.body).toHaveProperty('pagination');
  });
});