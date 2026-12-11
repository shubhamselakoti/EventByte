/**
 * Integration test for a failure in the middle of booking: if the seats were
 * reserved but the booking could not be saved, the seats must be given back.
 *
 * A database write failure is hard to cause for real, so this test makes
 * Booking.create fail once with jest.spyOn. Everything else is real.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent } = require('../helpers/bookings');

useTestDatabase();

afterEach(() => {
  jest.restoreAllMocks();
});

describe('booking when saving the booking fails', () => {
  it('returns the reserved seats and responds 500', async () => {
    const { event } = await setUpEvent({ totalSeats: 5 });
    const { token } = await registerAndLogin();
    jest.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('Simulated database failure'));
    jest.spyOn(console, 'error').mockImplementation(() => {}); // keep the expected error out of the test output

    const res = await bookTickets(token, event.id, { tickets: 2 });

    expect(res.status).toBe(500);
    expect((await Event.findById(event.id)).availableSeats).toBe(5);
  });
});