/**
 * Unit tests for the authorize middleware, which allows a request through only
 * when the authenticated user's role is one of the permitted roles.
 *
 * These are unit tests: req, res and next are simple stand-ins, because the
 * middleware's whole job is to call next() with or without an error.
 * The admin-only API endpoints will cover the same rule end to end.
 */
const authorize = require('../../../src/middleware/authorize');
const AppError = require('../../../src/utils/AppError');

/** Run the middleware for a request made by `user` and return what next() received. */
function runAuthorize(allowedRoles, user) {
  const req = { user };
  const res = {};
  const next = jest.fn();

  authorize(...allowedRoles)(req, res, next);

  expect(next).toHaveBeenCalledTimes(1);
  return next.mock.calls[0][0];
}

describe('authorize middleware', () => {
  it('lets an admin through to an admin-only route', () => {
    const error = runAuthorize(['admin'], { id: '1', role: 'admin' });

    expect(error).toBeUndefined();
  });

  it('blocks a normal user from an admin-only route with 403', () => {
    const error = runAuthorize(['admin'], { id: '2', role: 'user' });

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('lets any listed role through when several roles are allowed', () => {
    const error = runAuthorize(['user', 'admin'], { id: '2', role: 'user' });

    expect(error).toBeUndefined();
  });

  it('responds 401 if no user is attached (authenticate did not run)', () => {
    const error = runAuthorize(['admin'], undefined);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ statusCode: 401, code: 'AUTHENTICATION_REQUIRED' });
  });
});