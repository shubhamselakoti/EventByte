/**
 * Integration tests for input validation on POST /api/events.
 * Invalid events are rejected with 400 and a field-level error, and nothing is saved.
 */
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { createAdminAndLogin } = require('../helpers/auth');
const { daysFromNow, createEvent } = require('../helpers/events');

useTestDatabase();

let adminToken;
beforeEach(async () => {
  ({ token: adminToken } = await createAdminAndLogin());
});

/** Assert a 400 validation error naming `field`, with no event saved. */
async function expectValidationError(res, field) {
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
  expect(res.body.error.details).toEqual(
    expect.arrayContaining([expect.objectContaining({ field, message: expect.any(String) })])
  );
  expect(await Event.countDocuments()).toBe(0);
}

describe('POST /api/events validation', () => {
  it.each(['eventCode', 'name', 'venue', 'category', 'date', 'ticketPrice', 'totalSeats'])(
    'rejects an event without %s',
    async (field) => {
      const res = await createEvent(adminToken, { [field]: undefined });

      await expectValidationError(res, field);
    }
  );

  it.each([
    ['an unknown category', { category: 'party' }, 'category'],
    ['a negative ticket price', { ticketPrice: -1 }, 'ticketPrice'],
    ['zero seats', { totalSeats: 0 }, 'totalSeats'],
    ['a fractional number of seats', { totalSeats: 10.5 }, 'totalSeats'],
    ['an unparseable date', { date: 'next friday' }, 'date'],
    ['a date in the past', { date: daysFromNow(-1) }, 'date'],
    ['a blank name', { name: '   ' }, 'name'],
  ])('rejects %s', async (_description, overrides, field) => {
    const res = await createEvent(adminToken, overrides);

    await expectValidationError(res, field);
  });

  it('accepts a free event (ticket price 0)', async () => {
    const res = await createEvent(adminToken, { ticketPrice: 0 });

    expect(res.status).toBe(201);
    expect(res.body.event.ticketPrice).toBe(0);
  });
});