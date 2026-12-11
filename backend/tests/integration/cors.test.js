/**
 * Integration tests for CORS (Cross-Origin Resource Sharing). The React app runs on
 * a different origin from the API, and browsers block its requests unless the API
 * explicitly allows that origin. Only the configured frontend (CLIENT_URL) is allowed.
 */
const request = require('supertest');
const app = require('../../src/app');

const FRONTEND_ORIGIN = 'http://localhost:5173';
const OTHER_ORIGIN = 'http://evil.example.com';

describe('CORS', () => {
  it('answers the browser preflight check from the frontend, allowing the auth header and all methods', async () => {
    const res = await request(app)
      .options('/api/events')
      .set('Origin', FRONTEND_ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND_ORIGIN);
    expect(res.headers['access-control-allow-headers'].toLowerCase()).toContain('authorization');
    expect(res.headers['access-control-allow-methods']).toEqual(
      expect.stringMatching(/PUT.*DELETE|DELETE.*PUT/)
    );
  });

  it('lets the frontend read real responses, including error responses', async () => {
    const res = await request(app).get('/api/auth/me').set('Origin', FRONTEND_ORIGIN);

    expect(res.status).toBe(401);
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND_ORIGIN);
  });

  it('does not allow any other website to read responses', async () => {
    const res = await request(app).get('/api/auth/me').set('Origin', OTHER_ORIGIN);

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});