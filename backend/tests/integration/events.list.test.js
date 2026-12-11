/**
 * Integration tests for GET /api/events: any logged-in user can see
 * upcoming events, soonest first. Past events are hidden.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin, createAdminAndLogin } = require('../helpers/auth');
const { daysFromNow, createEvent } = require('../helpers/events');

useTestDatabase();

/** GET /api/events as the holder of `token` (omit for an anonymous request). */
function listEvents(token) {
  const req = request(app).get('/api/events');
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

describe('GET /api/events', () => {
  it('shows a normal user the upcoming events, soonest first', async () => {
    const { token: adminToken } = await createAdminAndLogin();
    await createEvent(adminToken, { eventCode: 'LATER', name: 'Later Show', date: daysFromNow(20) });
    await createEvent(adminToken, { eventCode: 'SOON', name: 'Soon Show', date: daysFromNow(2) });
    const { token: userToken } = await registerAndLogin();

    const res = await listEvents(userToken);

    expect(res.status).toBe(200);
    expect(res.body.events.map((event) => event.eventCode)).toEqual(['SOON', 'LATER']);
    expect(res.body.events[0]).toEqual({
      id: expect.any(String),
      eventCode: 'SOON',
      name: 'Soon Show',
      venue: 'City Arena',
      category: 'concert',
      date: expect.any(String),
      ticketPrice: 1500,
      totalSeats: 100,
      availableSeats: 100,
    });
  });

  it('hides events that have already started', async () => {
    const { token } = await registerAndLogin();
    // Past events cannot be created through the API, so insert one directly
    await Event.create({
      eventCode: 'PAST-1',
      name: 'Old Show',
      venue: 'City Arena',
      category: 'concert',
      date: daysFromNow(-1),
      ticketPrice: 500,
      totalSeats: 50,
      availableSeats: 50,
    });

    const res = await listEvents(token);

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('requires authentication', async () => {
    const res = await listEvents();

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });
});