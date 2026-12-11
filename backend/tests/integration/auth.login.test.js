/**
 * Integration tests for POST /api/auth/login.
 */
const jwt = require('jsonwebtoken');
const { useTestDatabase } = require('../helpers/db');
const { registerUser, loginUser } = require('../helpers/auth');

useTestDatabase();

beforeEach(async () => {
  await registerUser();
});

describe('POST /api/auth/login', () => {
  it('returns 200 with a signed JWT and the user details for correct credentials', async () => {
    const res = await loginUser();

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      name: 'Asha Verma',
      email: 'asha@example.com',
      role: 'user',
    });
    expect(res.body.user).not.toHaveProperty('password');

    // The token must be signed with our secret and identify the user and their role
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(payload.sub).toBe(res.body.user.id);
    expect(payload.role).toBe('user');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });
});