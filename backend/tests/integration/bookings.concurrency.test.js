/**
 * Concurrency tests for POST /api/events/:id/book: however many booking
 * requests arrive at the same moment, an event can never be oversold.
 */
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { bookTickets, setUpEvent } = require('../helpers/bookings');

useTestDatabase();

let userToken;
let event;

beforeEach(async () => {
  ({ event } = await setUpEvent({ totalSeats: 5 }));
  ({ token: userToken } = await registerAndLogin());
});

/** Fire `count` booking requests for `tickets` each, all at the same moment. */
function bookSimultaneously(count, tickets) {
  return Promise.all(
    Array.from({ length: count }, () => bookTickets(userToken, event.id, { tickets }))
  );
}

/** How many responses had each status code, e.g. { 201: 5, 409: 5 }. */
function countStatuses(responses) {
  return responses.reduce((counts, res) => {
    counts[res.status] = (counts[res.status] || 0) + 1;
    return counts;
  }, {});
}

describe('simultaneous bookings', () => {
  it('sells exactly the 5 available seats when 10 single-ticket requests arrive at once', async () => {
    const responses = await bookSimultaneously(10, 1);

    expect(countStatuses(responses)).toEqual({ 201: 5, 409: 5 });
    expect((await Event.findById(event.id)).availableSeats).toBe(0);
    expect(await Booking.countDocuments()).toBe(5);
  });

  it('accepts only one of three simultaneous 3-ticket requests for 5 seats', async () => {
    const responses = await bookSimultaneously(3, 3);

    expect(countStatuses(responses)).toEqual({ 201: 1, 409: 2 });
    expect((await Event.findById(event.id)).availableSeats).toBe(2);
    expect(await Booking.countDocuments()).toBe(1);
  });
});