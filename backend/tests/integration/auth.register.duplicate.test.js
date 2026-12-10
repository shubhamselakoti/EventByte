/**
 * Integration tests for duplicate email handling on POST /api/auth/register.
 * An email address may belong to only one account, regardless of letter case,
 * and even when two registrations arrive at the same moment.
 */
const User = require('../../src/models/User');
const { useTestDatabase } = require('../helpers/db');
const { registerUser } = require('../helpers/auth');

useTestDatabase();

/** Assert the response is a 409 duplicate-email error. */
function expectEmailConflict(res) {
  expect(res.status).toBe(409);
  expect(res.body.error).toMatchObject({
    code: 'EMAIL_ALREADY_EXISTS',
    message: expect.any(String),
  });
}

describe('POST /api/auth/register duplicate emails', () => {
  it('rejects a second registration with the same email', async () => {
    await registerUser();

    const res = await registerUser({ name: 'Someone Else' });

    expectEmailConflict(res);
    expect(await User.countDocuments()).toBe(1);
  });

  it('treats emails that differ only in letter case as duplicates', async () => {
    await registerUser({ email: 'asha@example.com' });

    const res = await registerUser({ email: 'Asha@Example.COM' });

    expectEmailConflict(res);
    expect(await User.countDocuments()).toBe(1);
  });

  it('allows only one of two simultaneous registrations with the same email', async () => {
    const responses = await Promise.all([registerUser(), registerUser()]);
    const statuses = responses.map((res) => res.status).sort();

    expect(statuses).toEqual([201, 409]);
    expectEmailConflict(responses.find((res) => res.status === 409));
    expect(await User.countDocuments()).toBe(1);
  });
});