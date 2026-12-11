/**
 * Integration tests for POST /api/bookings/:id/cancel: a successful cancellation.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent, cancelBooking } = require('../helpers/bookings');

useTestDatabase();

let token;
let event;
let bookingId;

beforeEach(async () => {
  ({ event } = await setUpEvent({ totalSeats: 10 }));
  ({ token } = await registerAndLogin());
  const res = await bookTickets(token, event.id, { tickets: 3 });
  bookingId = res.body.booking.id;
});

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the owner cancel, marking the booking as cancelled', async () => {
    const res = await cancelBooking(token, bookingId);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: bookingId, status: 'cancelled', tickets: 3 });
    expect((await Booking.findById(bookingId)).status).toBe('cancelled');
  });

  it("returns the booking's tickets to the available seats", async () => {
    expect((await Event.findById(event.id)).availableSeats).toBe(7);

    await cancelBooking(token, bookingId);

    expect((await Event.findById(event.id)).availableSeats).toBe(10);
  });

  it('requires authentication', async () => {
    const res = await cancelBooking(null, bookingId);

    expect(res.status).toBe(401);
  });
});