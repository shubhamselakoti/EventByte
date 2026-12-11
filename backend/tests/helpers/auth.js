/**
 * Shared test data and request helpers for authentication tests.
 */
const request = require('supertest');
const app = require('../../src/app');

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

module.exports = { validRegistration, registerUser, loginUser };