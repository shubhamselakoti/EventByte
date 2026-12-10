/**
 * Integration tests for input validation on POST /api/auth/register.
 * Invalid requests must be rejected with 400 and a consistent JSON error body,
 * and must never create a user.
 */
const User = require('../../src/models/User');
const { useTestDatabase } = require('../helpers/db');
const { registerUser } = require('../helpers/auth');

useTestDatabase();

/**
 * Assert the response is a 400 validation error that names `field`,
 * and that no user was saved.
 */
async function expectValidationError(res, field) {
  expect(res.status).toBe(400);
  expect(res.body.error).toMatchObject({
    code: 'VALIDATION_ERROR',
    message: expect.any(String),
  });
  expect(res.body.error.details).toEqual(
    expect.arrayContaining([expect.objectContaining({ field, message: expect.any(String) })])
  );
  expect(await User.countDocuments()).toBe(0);
}

describe('POST /api/auth/register validation', () => {
  it.each(['name', 'email', 'password'])('rejects a registration without %s', async (field) => {
    const res = await registerUser({ [field]: undefined });

    await expectValidationError(res, field);
  });

  it('rejects an invalid email address', async () => {
    const res = await registerUser({ email: 'not-an-email' });

    await expectValidationError(res, 'email');
  });

  it('rejects a password shorter than 8 characters', async () => {
    const res = await registerUser({ password: 'short' });

    await expectValidationError(res, 'password');
  });

  it('rejects a name that is only whitespace', async () => {
    const res = await registerUser({ name: '   ' });

    await expectValidationError(res, 'name');
  });
});