/**
 * Integration tests for GET /api/events/search: logged-in users can filter
 * upcoming events by name, venue, category, date range and price range,
 * with pagination. Past events never appear.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');
const { daysFromNow } = require('../helpers/events');

useTestDatabase();

let token;

beforeEach(async () => {
  ({ token } = await registerAndLogin());
  // Inserted directly so the test controls every field, including a past event
  const base = { totalSeats: 100, availableSeats: 100 };
  await Event.create([
    { ...base, eventCode: 'ROCK', name: 'Rock Night', venue: 'City Arena', category: 'concert', ticketPrice: 1500, date: daysFromNow(10) },
    { ...base, eventCode: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Note Club', category: 'concert', ticketPrice: 800, date: daysFromNow(20) },
    { ...base, eventCode: 'TECH', name: 'Tech Summit', venue: 'City Convention Centre', category: 'conference', ticketPrice: 5000, date: daysFromNow(30) },
    { ...base, eventCode: 'CRICKET', name: 'Cricket Final', venue: 'National Stadium', category: 'sports', ticketPrice: 2000, date: daysFromNow(40) },
    { ...base, eventCode: 'OLDROCK', name: 'Old Rock Show', venue: 'City Arena', category: 'concert', ticketPrice: 500, date: daysFromNow(-5) },
  ]);
});

/** GET /api/events/search with the given query parameters. */
function search(query = {}, authToken = token) {
  const req = request(app).get('/api/events/search').query(query);
  return authToken ? req.set('Authorization', `Bearer ${authToken}`) : req;
}

/** The event codes in a search response, in order. */
function codesOf(res) {
  return res.body.events.map((event) => event.eventCode);
}

describe('GET /api/events/search', () => {
  it('returns all upcoming events, soonest first, when no filters are given', async () => {
    const res = await search();

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(['ROCK', 'JAZZ', 'TECH', 'CRICKET']);
  });

  it.each([
    ['name (partial, any case)', { name: 'rOcK' }, ['ROCK']],
    ['venue (partial, any case)', { venue: 'city' }, ['ROCK', 'TECH']],
    ['category', { category: 'concert' }, ['ROCK', 'JAZZ']],
    ['date range', { dateFrom: daysFromNow(15), dateTo: daysFromNow(35) }, ['JAZZ', 'TECH']],
    ['price range (inclusive)', { minPrice: 800, maxPrice: 2000 }, ['ROCK', 'JAZZ', 'CRICKET']],
    ['several filters at once', { category: 'concert', maxPrice: 1000 }, ['JAZZ']],
  ])('filters by %s', async (_description, query, expectedCodes) => {
    const res = await search(query);

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(expectedCodes);
  });

  it('never returns past events, even when they match the filters', async () => {
    const res = await search({ name: 'old rock' });

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('treats special characters in text filters literally', async () => {
    const res = await search({ name: 'Rock (' });

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('paginates results and reports totals', async () => {
    const res = await search({ page: 2, limit: 3 });

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(['CRICKET']);
    expect(res.body.pagination).toEqual({ page: 2, limit: 3, total: 4, totalPages: 2 });
  });

  it('defaults to page 1 with 10 results per page', async () => {
    const res = await search();

    expect(res.body.pagination).toEqual({ page: 1, limit: 10, total: 4, totalPages: 1 });
  });

  it.each([
    ['a non-numeric price', { minPrice: 'cheap' }, 'minPrice'],
    ['a negative price', { maxPrice: -1 }, 'maxPrice'],
    ['minPrice above maxPrice', { minPrice: 3000, maxPrice: 1000 }, 'minPrice'],
    ['an invalid date', { dateFrom: 'soon' }, 'dateFrom'],
    ['dateFrom after dateTo', { dateFrom: daysFromNow(30), dateTo: daysFromNow(10) }, 'dateFrom'],
    ['an unknown category', { category: 'party' }, 'category'],
    ['page 0', { page: 0 }, 'page'],
    ['a limit above 100', { limit: 101 }, 'limit'],
  ])('rejects %s with 400', async (_description, query, field) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })])
    );
  });

  it('requires authentication', async () => {
    const res = await search({}, null);

    expect(res.status).toBe(401);
  });
});