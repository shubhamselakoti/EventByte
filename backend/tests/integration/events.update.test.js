/**
 * Integration tests for PUT /api/events/:id (admin only).
 * Admins may change any detail except seat counts (those change only through
 * add-seats and bookings). The unique event code rule still applies.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin, createAdminAndLogin } = require('../helpers/auth');
const { daysFromNow, createEvent } = require('../helpers/events');

useTestDatabase();

const UNKNOWN_ID = '507f1f77bcf86cd799439011'; // well-formed, but no such event

let adminToken;
let eventId;

beforeEach(async () => {
  ({ token: adminToken } = await createAdminAndLogin());
  const res = await createEvent(adminToken, { eventCode: 'ROCK-2027' });
  eventId = res.body.event.id;
});

/** PUT /api/events/:id with `changes` as the holder of `token`. */
function updateEvent(id, changes, token = adminToken) {
  const req = request(app).put(`/api/events/${id}`).send(changes);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

describe('PUT /api/events/:id', () => {
  it('lets an admin change some details, leaving the rest untouched', async () => {
    const newDate = daysFromNow(60);

    const res = await updateEvent(eventId, { name: 'Rock Night Deluxe', ticketPrice: 2000, date: newDate });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({
      id: eventId,
      eventCode: 'ROCK-2027',
      name: 'Rock Night Deluxe',
      venue: 'City Arena',
      ticketPrice: 2000,
      date: newDate,
      totalSeats: 100,
      availableSeats: 100,
    });
    const stored = await Event.findById(eventId);
    expect(stored.name).toBe('Rock Night Deluxe');
  });

  it('allows an event to keep its own code', async () => {
    const res = await updateEvent(eventId, { eventCode: 'rock-2027', name: 'Renamed' });

    expect(res.status).toBe(200);
    expect(res.body.event.eventCode).toBe('ROCK-2027');
  });

  it("rejects changing the code to another event's code with 409", async () => {
    await createEvent(adminToken, { eventCode: 'JAZZ-2027' });

    const res = await updateEvent(eventId, { eventCode: 'jazz-2027' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    expect((await Event.findById(eventId)).eventCode).toBe('ROCK-2027');
  });

  it.each([
    ['an empty body', {}, ''],
    ['a past date', { date: daysFromNow(-1) }, 'date'],
    ['a negative price', { ticketPrice: -5 }, 'ticketPrice'],
    ['a blank venue', { venue: '  ' }, 'venue'],
    ['an attempt to change seats directly', { totalSeats: 500 }, 'totalSeats'],
    ['an attempt to change available seats', { availableSeats: 500 }, 'availableSeats'],
  ])('rejects %s with 400 and changes nothing', async (_description, changes, field) => {
    const res = await updateEvent(eventId, changes);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })])
    );
    const stored = await Event.findById(eventId);
    expect(stored).toMatchObject({ name: 'Rock Night', ticketPrice: 1500, totalSeats: 100 });
  });

  it.each([
    ['an unknown id', UNKNOWN_ID],
    ['a malformed id', 'not-an-id'],
  ])('returns 404 for %s', async (_description, id) => {
    const res = await updateEvent(id, { name: 'Ghost' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('forbids a normal user from updating an event', async () => {
    const { token: userToken } = await registerAndLogin();

    const res = await updateEvent(eventId, { name: 'Hacked' }, userToken);

    expect(res.status).toBe(403);
    expect((await Event.findById(eventId)).name).toBe('Rock Night');
  });
});