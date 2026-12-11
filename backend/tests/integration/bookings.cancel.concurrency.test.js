/**
 * Concurrency test for POST /api/bookings/:id/cancel: when the same booking is
 * cancelled several times at the same moment, only one cancellation counts and
 * the seats are returned exactly once.
 */
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent, cancelBooking } = require('../helpers/bookings');

useTestDatabase();

describe('simultaneous cancellations of one booking', () => {
  it('cancels once, rejects the rest, and returns the seats only once', async () => {
    const { event } = await setUpEvent({ totalSeats: 10 });
    const { token } = await registerAndLogin();
    const booked = await bookTickets(token, event.id, { tickets: 3 });
    const bookingId = booked.body.booking.id;

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => cancelBooking(token, bookingId))
    );

    const statuses = responses.map((res) => res.status).sort();
    expect(statuses).toEqual([200, 409, 409, 409, 409]);
    expect((await Event.findById(event.id)).availableSeats).toBe(10); // not 10 + 4 x 3
  });
});