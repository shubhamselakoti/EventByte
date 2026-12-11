/**
 * Integration test for a failure in the middle of cancelling: if the booking was
 * marked cancelled but the seats could not be returned, the booking must stay
 * confirmed, so the user can retry and no seats are lost.
 *
 * A database write failure is hard to cause for real, so this test makes
 * Event.updateOne fail once with jest.spyOn. Everything else is real.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent, cancelBooking } = require('../helpers/bookings');

useTestDatabase();

afterEach(() => {
  jest.restoreAllMocks();
});

describe('cancelling when the seats cannot be returned', () => {
  it('keeps the booking confirmed and responds 500', async () => {
    const { event } = await setUpEvent({ totalSeats: 10 });
    const { token } = await registerAndLogin();
    const booked = await bookTickets(token, event.id, { tickets: 3 });
    const bookingId = booked.body.booking.id;
    jest.spyOn(Event, 'updateOne').mockRejectedValueOnce(new Error('Simulated database failure'));
    jest.spyOn(console, 'error').mockImplementation(() => {}); // keep the expected error out of the test output

    const res = await cancelBooking(token, bookingId);

    expect(res.status).toBe(500);
    expect((await Booking.findById(bookingId)).status).toBe('confirmed');

    // The user can simply try again
    const retry = await cancelBooking(token, bookingId);
    expect(retry.status).toBe(200);
    expect((await Event.findById(event.id)).availableSeats).toBe(10);
  });
});