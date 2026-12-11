/**
 * Integration tests for the unique event code rule on POST /api/events.
 * No two events may share a code, ignoring letter case and surrounding spaces,
 * even when two admins create events at the same moment.
 */
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { createAdminAndLogin } = require('../helpers/auth');
const { createEvent } = require('../helpers/events');

useTestDatabase();

let adminToken;
beforeEach(async () => {
  ({ token: adminToken } = await createAdminAndLogin());
});

/** Assert the response is a 409 duplicate-code error. */
function expectCodeConflict(res) {
  expect(res.status).toBe(409);
  expect(res.body.error).toMatchObject({
    code: 'EVENT_CODE_ALREADY_EXISTS',
    message: expect.any(String),
  });
}

describe('POST /api/events unique event code', () => {
  it('rejects a second event with the same code', async () => {
    await createEvent(adminToken, { eventCode: 'ROCK-2027' });

    const res = await createEvent(adminToken, { eventCode: 'ROCK-2027', name: 'Another Show' });

    expectCodeConflict(res);
    expect(await Event.countDocuments()).toBe(1);
  });

  it('stores codes in upper case and treats different letter case as the same code', async () => {
    const first = await createEvent(adminToken, { eventCode: '  rock-2027 ' });
    expect(first.body.event.eventCode).toBe('ROCK-2027');

    const res = await createEvent(adminToken, { eventCode: 'Rock-2027' });

    expectCodeConflict(res);
    expect(await Event.countDocuments()).toBe(1);
  });

  it('allows only one of two simultaneous creations with the same code', async () => {
    const responses = await Promise.all([
      createEvent(adminToken, { eventCode: 'ROCK-2027' }),
      createEvent(adminToken, { eventCode: 'ROCK-2027' }),
    ]);

    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await Event.countDocuments()).toBe(1);
  });
});