/**
 * Integration test for GET /api/health: a cheap, public "is the server up?" check.
 * Hosting platforms call it to decide whether a deployment is healthy, and it is a
 * handy first thing to open in a browser after deploying.
 */
const request = require('supertest');
const app = require('../../src/app');

describe('GET /api/health', () => {
  it('answers 200 with status ok, without needing a login', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});