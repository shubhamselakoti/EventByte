/**
 * Integration tests for POST /api/events/:id/add-seats (admin only).
 * Adding seats raises both the total and the available seats by the same amount.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin, createAdminAndLogin } = require('../helpers/auth');
const { createEvent } = require('../helpers/events');

useTestDatabase();

const UNKNOWN_ID = '507f1f77bcf86cd799439011'; // well-formed, but no such event

let adminToken;
let eventId;

beforeEach(async () => {
  ({ token: adminToken } = await createAdminAndLogin());
  const res = await createEvent(adminToken, { totalSeats: 100 });
  eventId = res.body.event.id;
});

/** POST /api/events/:id/add-seats with `body` as the holder of `token`. */
function addSeats(id, body, token = adminToken) {
  return request(app)
    .post(`/api/events/${id}/add-seats`)
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats, raising total and available seats', async () => {
    const res = await addSeats(eventId, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id: eventId, totalSeats: 150, availableSeats: 150 });
  });

  it('keeps already-sold seats sold', async () => {
    // Simulate 60 tickets already booked
    await Event.findByIdAndUpdate(eventId, { availableSeats: 40 });

    const res = await addSeats(eventId, { seats: 10 });

    expect(res.body.event).toMatchObject({ totalSeats: 110, availableSeats: 50 });
  });

  it('counts both of two simultaneous additions', async () => {
    await Promise.all([addSeats(eventId, { seats: 10 }), addSeats(eventId, { seats: 10 })]);

    const stored = await Event.findById(eventId);
    expect(stored).toMatchObject({ totalSeats: 120, availableSeats: 120 });
  });

  it.each([
    ['a missing seats value', {}],
    ['zero seats', { seats: 0 }],
    ['negative seats', { seats: -5 }],
    ['a fractional number of seats', { seats: 2.5 }],
    ['a non-numeric value', { seats: 'ten' }],
  ])('rejects %s with 400 and changes nothing', async (_description, body) => {
    const res = await addSeats(eventId, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'seats' })])
    );
    expect(await Event.findById(eventId)).toMatchObject({ totalSeats: 100, availableSeats: 100 });
  });

  it.each([
    ['an unknown id', UNKNOWN_ID],
    ['a malformed id', 'not-an-id'],
  ])('returns 404 for %s', async (_description, id) => {
    const res = await addSeats(id, { seats: 5 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('forbids a normal user from adding seats', async () => {
    const { token: userToken } = await registerAndLogin();

    const res = await addSeats(eventId, { seats: 5 }, userToken);

    expect(res.status).toBe(403);
    expect(await Event.findById(eventId)).toMatchObject({ totalSeats: 100 });
  });
});