/**
 * Integration tests for POST /api/auth/register.
 * These go through the full stack: HTTP -> route -> controller -> service -> MongoDB.
 */
const bcrypt = require('bcryptjs');
const User = require('../../src/models/User');
const { useTestDatabase } = require('../helpers/db');
const { validRegistration, registerUser } = require('../helpers/auth');

useTestDatabase();

describe('POST /api/auth/register', () => {
  it('registers a new user and returns 201 with the user details (without the password)', async () => {
    const res = await registerUser();

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Asha Verma',
      email: 'asha@example.com',
      role: 'user',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('stores a bcrypt hash of the password, never the plain text', async () => {
    await registerUser();

    const storedUser = await User.findOne({ email: 'asha@example.com' }).select('+password');

    expect(storedUser.password).not.toBe(validRegistration.password);
    expect(await bcrypt.compare(validRegistration.password, storedUser.password)).toBe(true);
  });

  it('ignores a role sent by the client, so nobody can register as an admin', async () => {
    const res = await registerUser({ role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');

    const storedUser = await User.findOne({ email: 'asha@example.com' });
    expect(storedUser.role).toBe('user');
  });
});