/**
 * Authorization middleware: allows the request only if the logged-in user's
 * role is one of `allowedRoles`. Must run after `authenticate`.
 *
 * Usage: router.post('/', authenticate, authorize('admin'), controller)
 *
 * 401 = "we don't know who you are"; 403 = "we know who you are, but you may not do this".
 */
const AppError = require('../utils/AppError');

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Please log in to continue'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to do this'));
    }
    return next();
  };
}

module.exports = authorize;