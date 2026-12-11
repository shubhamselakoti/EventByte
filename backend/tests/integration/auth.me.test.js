/**
 * Integration tests for GET /api/auth/me, which exercises the authentication
 * middleware: only requests carrying a valid, unexpired JWT for an existing
 * user may reach a protected endpoint.
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { useTestDatabase } = require('../helpers/db');
const { registerAndLogin } = require('../helpers/auth');

useTestDatabase();

/** Call GET /api/auth/me, optionally with an Authorization header. */
function getMe(authorizationHeader) {
  const req = request(app).get('/api/auth/me');
  return authorizationHeader ? req.set('Authorization', authorizationHeader) : req;
}

/** Assert the response is a 401 with the given error code. */
function expectUnauthorized(res, code) {
  expect(res.status).toBe(401);
  expect(res.body.error).toMatchObject({ code, message: expect.any(String) });
  expect(res.body).not.toHaveProperty('user');
}

describe('GET /api/auth/me', () => {
  it('returns the logged-in user for a valid Bearer token', async () => {
    const { token, user } = await registerAndLogin();

    const res = await getMe(`Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(user);
  });

  it('rejects a request without an Authorization header', async () => {
    const res = await getMe();

    expectUnauthorized(res, 'AUTHENTICATION_REQUIRED');
  });

  it('rejects a header that does not use the Bearer scheme', async () => {
    const { token } = await registerAndLogin();

    const res = await getMe(`Token ${token}`);

    expectUnauthorized(res, 'AUTHENTICATION_REQUIRED');
  });

  it('rejects a token signed with a different secret', async () => {
    const { user } = await registerAndLogin();
    const forged = jwt.sign({ role: 'admin' }, 'attacker-secret', { subject: user.id });

    const res = await getMe(`Bearer ${forged}`);

    expectUnauthorized(res, 'INVALID_TOKEN');
  });

  it('rejects an expired token', async () => {
    const { user } = await registerAndLogin();
    const expired = jwt.sign(
      { role: user.role, exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_SECRET,
      { subject: user.id }
    );

    const res = await getMe(`Bearer ${expired}`);

    expectUnauthorized(res, 'INVALID_TOKEN');
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const { token } = await registerAndLogin();
    await User.deleteMany({});

    const res = await getMe(`Bearer ${token}`);

    expectUnauthorized(res, 'INVALID_TOKEN');
  });
});