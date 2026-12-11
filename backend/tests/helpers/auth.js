/**
 * Shared test data and request helpers for authentication tests.
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');

/** A registration payload that passes all validation rules. Frozen so no test can mutate it. */
const validRegistration = Object.freeze({
  name: 'Asha Verma',
  email: 'asha@example.com',
  password: 'Secret123!',
});

/**
 * Send POST /api/auth/register with the valid payload, replacing any fields in `overrides`.
 * Setting a field to `undefined` removes it from the request, because JSON
 * serialisation drops undefined values, e.g. registerUser({ email: undefined }).
 */
function registerUser(overrides = {}) {
  return request(app)
    .post('/api/auth/register')
    .send({ ...validRegistration, ...overrides });
}

/**
 * Send POST /api/auth/login with the valid user's credentials, replacing any fields in `overrides`.
 * As with registerUser, setting a field to `undefined` removes it from the request.
 */
function loginUser(overrides = {}) {
  const { email, password } = validRegistration;
  return request(app)
    .post('/api/auth/login')
    .send({ email, password, ...overrides });
}

/**
 * Register the valid user (with optional overrides), log them in, and return { token, user }.
 * Use it in tests that need an authenticated request.
 */
async function registerAndLogin(overrides = {}) {
  const { email, password } = { ...validRegistration, ...overrides };
  await registerUser(overrides);
  const res = await loginUser({ email, password });
  return res.body;
}

/**
 * Create an admin directly in the database and log them in through the API.
 * Admins cannot self-register (by design), so tests insert one the way a
 * seed script would. Returns { token, user }.
 */
async function createAdminAndLogin() {
  const email = 'admin@example.com';
  const password = 'AdminPass123!';
  await User.create({
    name: 'Admin User',
    email,
    password: await bcrypt.hash(password, 10),
    role: 'admin',
  });
  const res = await loginUser({ email, password });
  return res.body;
}

module.exports = {
  validRegistration,
  registerUser,
  loginUser,
  registerAndLogin,
  createAdminAndLogin,
};