/**
 * Integration tests for deleting events that have bookings.
 * An event with confirmed bookings cannot be deleted: people hold tickets for it.
 * Once those bookings are cancelled, it can be, and users keep their history.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent, cancelBooking } = require('../helpers/bookings');

useTestDatabase();

let adminToken;
let userToken;
let event;
let bookingId;

beforeEach(async () => {
  ({ adminToken, event } = await setUpEvent());
  ({ token: userToken } = await registerAndLogin());
  const res = await bookTickets(userToken, event.id, { tickets: 2 });
  bookingId = res.body.booking.id;
});

/** DELETE /api/events/:id as the admin. */
function deleteEvent() {
  return request(app).delete(`/api/events/${event.id}`).set('Authorization', `Bearer ${adminToken}`);
}

describe('DELETE /api/events/:id when the event has bookings', () => {
  it('refuses to delete an event with confirmed bookings', async () => {
    const res = await deleteEvent();

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'EVENT_HAS_BOOKINGS', message: expect.any(String) });
    expect(await Event.findById(event.id)).not.toBeNull();
    expect((await Booking.findById(bookingId)).status).toBe('confirmed');
  });

  it('deletes the event once every booking is cancelled, keeping the booking history', async () => {
    await cancelBooking(userToken, bookingId);

    const res = await deleteEvent();

    expect(res.status).toBe(204);
    expect(await Event.findById(event.id)).toBeNull();

    const mine = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.bookings).toHaveLength(1);
    expect(mine.body.bookings[0]).toMatchObject({ status: 'cancelled', event: null });
  });
});