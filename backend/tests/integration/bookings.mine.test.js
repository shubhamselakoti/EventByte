/**
 * Integration tests for GET /api/bookings/me: users see only their own
 * bookings, newest first, including cancelled ones.
 */
const request = require('supertest');
const app = require('../../src/app');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { createEvent } = require('../helpers/events');
const { bookTickets, setUpEvent } = require('../helpers/bookings');

useTestDatabase();

/** GET /api/bookings/me as the holder of `token`. */
function getMyBookings(token) {
  const req = request(app).get('/api/bookings/me');
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

describe('GET /api/bookings/me', () => {
  it("lists only the user's own bookings, newest first, with event details", async () => {
    const { adminToken, event: rock } = await setUpEvent({ eventCode: 'ROCK', name: 'Rock Night' });
    const jazz = (await createEvent(adminToken, { eventCode: 'JAZZ', name: 'Jazz Evening' })).body.event;
    const { token: ashaToken } = await registerAndLogin();
    const { token: benToken } = await registerAndLogin({ name: 'Ben', email: 'ben@example.com' });

    await bookTickets(ashaToken, rock.id, { tickets: 1 });
    await bookTickets(benToken, rock.id, { tickets: 4 }); // someone else's booking
    await bookTickets(ashaToken, jazz.id, { tickets: 2 });

    const res = await getMyBookings(ashaToken);

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b) => [b.event.eventCode, b.tickets])).toEqual([
      ['JAZZ', 2],
      ['ROCK', 1],
    ]);
    expect(res.body.bookings[0]).toMatchObject({
      event: { id: jazz.id, name: 'Jazz Evening' },
      status: 'confirmed',
      totalPrice: 3000,
    });
  });

  it('includes cancelled bookings so users keep their full history', async () => {
    const { event } = await setUpEvent();
    const { token } = await registerAndLogin();
    const booked = await bookTickets(token, event.id, { tickets: 1 });
    await Booking.findByIdAndUpdate(booked.body.booking.id, { status: 'cancelled' });

    const res = await getMyBookings(token);

    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].status).toBe('cancelled');
  });

  it('returns an empty list for a user with no bookings', async () => {
    const { token } = await registerAndLogin();

    const res = await getMyBookings(token);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });

  it('requires authentication', async () => {
    const res = await getMyBookings(null);

    expect(res.status).toBe(401);
  });
});