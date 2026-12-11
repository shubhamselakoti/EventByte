/**
 * Integration tests for the cancellation business rules on POST /api/bookings/:id/cancel.
 * Every rejected cancellation must leave the booking and the seats unchanged.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { daysFromNow } = require('../helpers/events');
const { bookTickets, setUpEvent, cancelBooking } = require('../helpers/bookings');

useTestDatabase();

const UNKNOWN_ID = '507f1f77bcf86cd799439011'; // well-formed, but no such booking

let ownerToken;
let adminToken;
let event;
let bookingId;

beforeEach(async () => {
  ({ adminToken, event } = await setUpEvent({ totalSeats: 10 }));
  ({ token: ownerToken } = await registerAndLogin());
  const res = await bookTickets(ownerToken, event.id, { tickets: 3 });
  bookingId = res.body.booking.id;
});

/** Assert the booking is still confirmed and its 3 tickets are still taken (7 of 10 seats left). */
async function expectBookingUntouched() {
  expect((await Booking.findById(bookingId)).status).toBe('confirmed');
  expect((await Event.findById(event.id)).availableSeats).toBe(7);
}

describe('POST /api/bookings/:id/cancel business rules', () => {
  it("does not let a user cancel someone else's booking", async () => {
    const { token: otherToken } = await registerAndLogin({ name: 'Ben', email: 'ben@example.com' });

    const res = await cancelBooking(otherToken, bookingId);

    // 404, not 403: other people's bookings must look exactly like bookings that do not exist
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
    await expectBookingUntouched();
  });

  it('does not let an admin cancel a customer booking either', async () => {
    const res = await cancelBooking(adminToken, bookingId);

    expect(res.status).toBe(404);
    await expectBookingUntouched();
  });

  it('rejects cancelling the same booking twice, returning the seats only once', async () => {
    await cancelBooking(ownerToken, bookingId);

    const res = await cancelBooking(ownerToken, bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'BOOKING_ALREADY_CANCELLED', message: expect.any(String) });
    expect((await Event.findById(event.id)).availableSeats).toBe(10);
  });

  it('rejects cancelling once the event has started', async () => {
    await Event.findByIdAndUpdate(event.id, { date: daysFromNow(-1) });

    const res = await cancelBooking(ownerToken, bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'EVENT_ALREADY_STARTED', message: expect.any(String) });
    await expectBookingUntouched();
  });

  it.each([
    ['an unknown booking', UNKNOWN_ID],
    ['a malformed booking id', 'not-an-id'],
  ])('returns 404 for %s', async (_description, id) => {
    const res = await cancelBooking(ownerToken, id);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
  });
});