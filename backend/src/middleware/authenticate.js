/**
 * Authentication middleware: lets a request through only if it carries a valid JWT
 * for a user who still exists. On success, `req.user` holds that user's public details.
 *
 * Expected header:  Authorization: Bearer <token>
 */
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/token');
const { toPublicUser } = require('../services/auth.service');

const BEARER_PREFIX = 'Bearer ';

async function authenticate(req, res, next) {
  const header = req.get('Authorization');
  if (!header || !header.startsWith(BEARER_PREFIX)) {
    throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Please log in to continue');
  }

  const token = header.slice(BEARER_PREFIX.length);
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    // Bad signature, malformed, or expired: the client should simply log in again
    throw new AppError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired');
  }

  // Load the user fresh, so deleted accounts and changed roles take effect immediately
  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired');
  }

  req.user = toPublicUser(user);
  next();
}

module.exports = authenticate;