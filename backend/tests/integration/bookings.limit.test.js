/**
 * Integration tests for the per-user ticket limit on POST /api/events/:id/book:
 * one user may hold at most 5 tickets for one event, across all of their
 * confirmed bookings. Cancelled bookings do not count towards the limit.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { createEvent } = require('../helpers/events');
const { bookTickets, setUpEvent, cancelBooking } = require('../helpers/bookings');

useTestDatabase();

let adminToken;
let userToken;
let event;

beforeEach(async () => {
  ({ adminToken, event } = await setUpEvent({ totalSeats: 20 }));
  ({ token: userToken } = await registerAndLogin());
});

const availableSeats = async (eventId = event.id) => (await Event.findById(eventId)).availableSeats;

describe('per-user ticket limit', () => {
  it('accepts exactly 5 tickets in one booking', async () => {
    const res = await bookTickets(userToken, event.id, { tickets: 5 });

    expect(res.status).toBe(201);
    expect(res.body.booking.tickets).toBe(5);
    expect(await availableSeats()).toBe(15);
  });

  it('rejects more than 5 tickets in one booking with 400', async () => {
    const res = await bookTickets(userToken, event.id, { tickets: 6 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      expect.objectContaining({ field: 'tickets', message: 'You can book at most 5 tickets' }),
    ]);
    expect(await availableSeats()).toBe(20);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects a booking that would take the user above 5 tickets for the event with 409', async () => {
    await bookTickets(userToken, event.id, { tickets: 3 });

    const res = await bookTickets(userToken, event.id, { tickets: 3 });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'TICKET_LIMIT_EXCEEDED',
      message: 'You can book at most 5 tickets per event. You already have 3, so you can book 2 more.',
    });
    expect(await availableSeats()).toBe(17);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it('says so plainly when the user already holds all 5 tickets', async () => {
    await bookTickets(userToken, event.id, { tickets: 5 });

    const res = await bookTickets(userToken, event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'TICKET_LIMIT_EXCEEDED',
      message: 'You can book at most 5 tickets per event, and you already have 5.',
    });
  });

  it('lets the user top up to exactly 5 tickets over several bookings', async () => {
    expect((await bookTickets(userToken, event.id, { tickets: 2 })).status).toBe(201);
    expect((await bookTickets(userToken, event.id, { tickets: 2 })).status).toBe(201);
    expect((await bookTickets(userToken, event.id, { tickets: 1 })).status).toBe(201);

    expect(await availableSeats()).toBe(15);
  });

  it('does not count cancelled bookings', async () => {
    const first = await bookTickets(userToken, event.id, { tickets: 5 });
    await cancelBooking(userToken, first.body.booking.id);

    const res = await bookTickets(userToken, event.id, { tickets: 5 });

    expect(res.status).toBe(201);
    expect(await availableSeats()).toBe(15);
  });

  it('applies to each event separately', async () => {
    const other = (await createEvent(adminToken, { eventCode: 'OTHER-2027', totalSeats: 20 })).body.event;
    await bookTickets(userToken, event.id, { tickets: 5 });

    const res = await bookTickets(userToken, other.id, { tickets: 5 });

    expect(res.status).toBe(201);
  });

  it('applies to each user separately', async () => {
    await bookTickets(userToken, event.id, { tickets: 5 });
    const { token: otherToken } = await registerAndLogin({ email: 'ravi@example.com' });

    const res = await bookTickets(otherToken, event.id, { tickets: 5 });

    expect(res.status).toBe(201);
    expect(await availableSeats()).toBe(10);
  });

  it('does not use up the allowance when a booking fails for lack of seats', async () => {
    await Event.findByIdAndUpdate(event.id, { availableSeats: 2 });
    const failed = await bookTickets(userToken, event.id, { tickets: 3 });
    expect(failed.body.error.code).toBe('NOT_ENOUGH_SEATS');

    await Event.findByIdAndUpdate(event.id, { availableSeats: 20 });
    const res = await bookTickets(userToken, event.id, { tickets: 5 });

    expect(res.status).toBe(201);
  });

  it('counts confirmed bookings made before the limit existed', async () => {
    // Saved directly, as an older version of the app would have, with no tally behind it
    const { token: oldToken, user } = await registerAndLogin({ email: 'old@example.com' });
    await Booking.create([
      { user: user.id, event: event.id, tickets: 4, ticketPrice: 1500, totalPrice: 6000 },
      { user: user.id, event: event.id, tickets: 9, ticketPrice: 1500, totalPrice: 13500, status: 'cancelled' },
    ]);

    const refused = await bookTickets(oldToken, event.id, { tickets: 2 });
    const accepted = await bookTickets(oldToken, event.id, { tickets: 1 });

    expect(refused.status).toBe(409);
    expect(refused.body.error.message).toBe(
      'You can book at most 5 tickets per event. You already have 4, so you can book 1 more.'
    );
    expect(accepted.status).toBe(201);
  });

  it('holds under simultaneous requests: five 2-ticket requests give the user only 4 tickets', async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => bookTickets(userToken, event.id, { tickets: 2 }))
    );

    const created = responses.filter((res) => res.status === 201);
    const refused = responses.filter((res) => res.status === 409);
    expect(created).toHaveLength(2);
    expect(refused).toHaveLength(3);
    refused.forEach((res) => expect(res.body.error.code).toBe('TICKET_LIMIT_EXCEEDED'));
    expect(await availableSeats()).toBe(16);
    expect(await Booking.countDocuments()).toBe(2);
  });
});
