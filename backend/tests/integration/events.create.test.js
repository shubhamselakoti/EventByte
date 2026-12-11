/**
 * Integration tests for POST /api/events (admin only).
 */
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin, createAdminAndLogin } = require('../helpers/auth');
const { validEvent, createEvent } = require('../helpers/events');

useTestDatabase();

describe('POST /api/events', () => {
  it('lets an admin create an event, with all seats initially available', async () => {
    const { token } = await createAdminAndLogin();
    const payload = validEvent();

    const res = await createEvent(token, payload);

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({
      id: expect.any(String),
      eventCode: payload.eventCode,
      name: payload.name,
      venue: payload.venue,
      category: payload.category,
      date: payload.date,
      ticketPrice: payload.ticketPrice,
      totalSeats: payload.totalSeats,
      availableSeats: payload.totalSeats,
    });
    expect(await Event.countDocuments()).toBe(1);
  });

  it('forbids a normal user from creating an event', async () => {
    const { token } = await registerAndLogin();

    const res = await createEvent(token);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(await Event.countDocuments()).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await createEvent(undefined);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });
});