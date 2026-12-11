/**
 * Integration tests for DELETE /api/events/:id (admin only).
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
  const res = await createEvent(adminToken);
  eventId = res.body.event.id;
});

/** DELETE /api/events/:id as the holder of `token`. */
function deleteEvent(id, token = adminToken) {
  return request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
}

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event, responding 204 with no body', async () => {
    const res = await deleteEvent(eventId);

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    expect(await Event.findById(eventId)).toBeNull();
  });

  it('returns 404 when deleting the same event twice', async () => {
    await deleteEvent(eventId);

    const res = await deleteEvent(eventId);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it.each([
    ['an unknown id', UNKNOWN_ID],
    ['a malformed id', 'not-an-id'],
  ])('returns 404 for %s', async (_description, id) => {
    const res = await deleteEvent(id);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('forbids a normal user from deleting an event', async () => {
    const { token: userToken } = await registerAndLogin();

    const res = await deleteEvent(eventId, userToken);

    expect(res.status).toBe(403);
    expect(await Event.findById(eventId)).not.toBeNull();
  });
});