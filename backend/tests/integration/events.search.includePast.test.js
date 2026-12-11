/**
 * Integration tests for GET /api/events/search?includePast=true: admins may list events
 * that have already happened (so they can review and clean them up). Everyone else only
 * ever sees upcoming events.
 */
const request = require('supertest');
const app = require('../../src/app');
const Event = require('../../src/models/Event');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin, createAdminAndLogin } = require('../helpers/auth');
const { daysFromNow } = require('../helpers/events');

useTestDatabase();

let adminToken;

beforeEach(async () => {
  ({ token: adminToken } = await createAdminAndLogin());
  const base = { venue: 'City Arena', category: 'concert', ticketPrice: 1000, totalSeats: 100, availableSeats: 100 };
  await Event.create([
    { ...base, eventCode: 'OLD', name: 'Old Show', date: daysFromNow(-10) },
    { ...base, eventCode: 'NEW', name: 'New Show', date: daysFromNow(10) },
    { ...base, eventCode: 'NEWER', name: 'Newer Show', date: daysFromNow(20) },
  ]);
});

/** GET /api/events/search with the given query as the holder of `token`. */
function search(query, token = adminToken) {
  return request(app).get('/api/events/search').query(query).set('Authorization', `Bearer ${token}`);
}

const codesOf = (res) => res.body.events.map((event) => event.eventCode);

describe('GET /api/events/search includePast', () => {
  it('lets an admin list past events together with upcoming ones, in date order', async () => {
    const res = await search({ includePast: 'true' });

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(['OLD', 'NEW', 'NEWER']);
    expect(res.body.pagination.total).toBe(3);
  });

  it('still lists only upcoming events for an admin who does not ask for more', async () => {
    expect(codesOf(await search({}))).toEqual(['NEW', 'NEWER']);
    expect(codesOf(await search({ includePast: 'false' }))).toEqual(['NEW', 'NEWER']);
  });

  it('combines with the other filters', async () => {
    const res = await search({ includePast: 'true', name: 'old' });

    expect(codesOf(res)).toEqual(['OLD']);
  });

  it('forbids a normal user from asking for past events', async () => {
    const { token: userToken } = await registerAndLogin();

    const res = await search({ includePast: 'true' }, userToken);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('still lets a normal user search upcoming events as before', async () => {
    const { token: userToken } = await registerAndLogin();

    const res = await search({ includePast: 'false' }, userToken);

    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(['NEW', 'NEWER']);
  });

  it('rejects a value that is not true or false', async () => {
    const res = await search({ includePast: 'yes' });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'includePast' })])
    );
  });
});