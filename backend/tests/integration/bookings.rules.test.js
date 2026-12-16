/**
 * Integration tests for the booking business rules on POST /api/events/:id/book.
 * Every rejected booking must leave the available seats unchanged and save nothing.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { daysFromNow } = require('../helpers/events');
const { bookTickets, setUpEvent } = require('../helpers/bookings');

useTestDatabase();

const UNKNOWN_ID = '507f1f77bcf86cd799439011'; // well-formed, but no such event

let userToken;
let event;

beforeEach(async () => {
  ({ event } = await setUpEvent({ totalSeats: 5 }));
  ({ token: userToken } = await registerAndLogin());
});

/** Assert nothing changed: all 5 seats still available and no booking saved. */
async function expectNothingBooked() {
  expect((await Event.findById(event.id)).availableSeats).toBe(5);
  expect(await Booking.countDocuments()).toBe(0);
}

describe('POST /api/events/:id/book business rules', () => {
  it.each([
    ['a missing ticket count', {}],
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -2 }],
    ['a fractional ticket count', { tickets: 1.5 }],
    ['a ticket count sent as text', { tickets: '2' }],
  ])('rejects %s with 400', async (_description, body) => {
    const res = await bookTickets(userToken, event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'tickets' })])
    );
    await expectNothingBooked();
  });

  it('rejects more tickets than are available with 409', async () => {
    // Stay within the 5-ticket limit per user, so the only problem is the seat count
    await Event.findByIdAndUpdate(event.id, { availableSeats: 3 });

    const res = await bookTickets(userToken, event.id, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'NOT_ENOUGH_SEATS', message: expect.any(String) });
    expect((await Event.findById(event.id)).availableSeats).toBe(3);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects booking an event that has already started with 409', async () => {
    // Past events cannot be created through the API, so move this one into the past directly
    await Event.findByIdAndUpdate(event.id, { date: daysFromNow(-1) });

    const res = await bookTickets(userToken, event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'EVENT_ALREADY_STARTED', message: expect.any(String) });
    await expectNothingBooked();
  });

  it.each([
    ['an unknown event', UNKNOWN_ID],
    ['a malformed event id', 'not-an-id'],
  ])('returns 404 for %s', async (_description, eventId) => {
    const res = await bookTickets(userToken, eventId, { tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    expect(await Booking.countDocuments()).toBe(0);
  });
});