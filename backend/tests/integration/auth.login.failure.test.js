/**
 * Integration tests for rejected logins on POST /api/auth/login.
 * Wrong credentials get 401 with one identical message, so an attacker
 * cannot tell whether an email is registered (no "user enumeration").
 */
const { useTestDatabase } = require('../helpers/db');
const { registerUser, loginUser } = require('../helpers/auth');

useTestDatabase();

beforeEach(async () => {
  await registerUser();
});

/** Assert the response is the generic 401 invalid-credentials error with no token. */
function expectInvalidCredentials(res) {
  expect(res.status).toBe(401);
  expect(res.body.error).toEqual({
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid email or password',
  });
  expect(res.body).not.toHaveProperty('token');
}

describe('POST /api/auth/login failures', () => {
  it('rejects a wrong password with 401', async () => {
    const res = await loginUser({ password: 'WrongPassword1!' });

    expectInvalidCredentials(res);
  });

  it('rejects an unregistered email with the same 401 response', async () => {
    const res = await loginUser({ email: 'nobody@example.com' });

    expectInvalidCredentials(res);
  });

  it.each(['email', 'password'])('rejects a login without %s with 400', async (field) => {
    const res = await loginUser({ [field]: undefined });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })])
    );
  });

  it('accepts the email in any letter case', async () => {
    const res = await loginUser({ email: '  Asha@Example.COM ' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });
});