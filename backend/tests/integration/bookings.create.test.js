/**
 * Integration tests for POST /api/events/:id/book: a successful booking.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent } = require('../helpers/bookings');

useTestDatabase();

let userToken;
let user;
let adminToken;
let event;

beforeEach(async () => {
  ({ adminToken, event } = await setUpEvent({ ticketPrice: 1500, totalSeats: 100 }));
  ({ token: userToken, user } = await registerAndLogin());
});

describe('POST /api/events/:id/book', () => {
  it('books tickets, returning the booking with the total price', async () => {
    const before = Date.now();

    const res = await bookTickets(userToken, event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toEqual({
      id: expect.any(String),
      event: {
        id: event.id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        date: event.date,
      },
      tickets: 3,
      ticketPrice: 1500,
      totalPrice: 4500,
      status: 'confirmed',
      bookedAt: expect.any(String),
    });
    const bookedAt = new Date(res.body.booking.bookedAt).getTime();
    expect(bookedAt).toBeGreaterThanOrEqual(before);
    expect(bookedAt).toBeLessThanOrEqual(Date.now());
  });

  it('reduces the available seats by the number of tickets', async () => {
    await bookTickets(userToken, event.id, { tickets: 3 });

    const stored = await Event.findById(event.id);
    expect(stored).toMatchObject({ totalSeats: 100, availableSeats: 97 });
  });

  it('stores the booking against the user and the event', async () => {
    const res = await bookTickets(userToken, event.id, { tickets: 2 });

    const stored = await Booking.findById(res.body.booking.id);
    expect(stored.user.toString()).toBe(user.id);
    expect(stored.event.toString()).toBe(event.id);
    expect(stored).toMatchObject({ tickets: 2, totalPrice: 3000, status: 'confirmed' });
  });

  it('keeps the price paid even if the ticket price changes later', async () => {
    const res = await bookTickets(userToken, event.id, { tickets: 2 });

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 9999 });

    const stored = await Booking.findById(res.body.booking.id);
    expect(stored).toMatchObject({ ticketPrice: 1500, totalPrice: 3000 });
  });

  it('allows booking every remaining seat', async () => {
    await Event.findByIdAndUpdate(event.id, { availableSeats: 4 }); // stay within the per-user limit

    const res = await bookTickets(userToken, event.id, { tickets: 4 });

    expect(res.status).toBe(201);
    expect((await Event.findById(event.id)).availableSeats).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await bookTickets(null, event.id, { tickets: 1 });

    expect(res.status).toBe(401);
  });
});