/**
 * Integration tests for POST /api/auth/register.
 * These go through the full stack: HTTP -> route -> controller -> service -> MongoDB.
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const db = require('../helpers/db');

beforeAll(db.connect);
afterEach(db.clearDatabase);
afterAll(db.disconnect);

const validRegistration = {
  name: 'Asha Verma',
  email: 'asha@example.com',
  password: 'Secret123!',
};

/** Send a registration request; `overrides` replaces individual fields. */
function registerUser(overrides = {}) {
  return request(app)
    .post('/api/auth/register')
    .send({ ...validRegistration, ...overrides });
}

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
});