/**
 * Integration tests for errors that are not specific to one endpoint:
 * malformed JSON and unknown URLs must produce our standard JSON error format.
 */
const request = require('supertest');
const app = require('../../src/app');

describe('malformed requests', () => {
  it('answers a body that is not valid JSON with 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "asha@example.com", ');

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'INVALID_JSON',
      message: 'The request body is not valid JSON',
    });
  });
});

describe('unknown URLs', () => {
  it.each([
    ['GET', '/api/nothing-here'],
    ['POST', '/api/auth/unknown'],
    ['DELETE', '/somewhere/else'],
  ])('answers %s %s with a JSON 404', async (method, url) => {
    const res = await request(app)[method.toLowerCase()](url);

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({
      code: 'ROUTE_NOT_FOUND',
      message: `Cannot ${method} ${url}`,
    });
  });
});