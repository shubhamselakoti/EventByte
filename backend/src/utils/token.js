/**
 * JSON Web Token helpers.
 *
 * The secret is read at call time (not at import time) so the value from
 * .env, or from the test setup, is always the one in use.
 */
const jwt = require('jsonwebtoken');

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // Fail loudly: signing with an undefined secret would be a security hole
    throw new Error('JWT_SECRET is not set. Add it to backend/.env');
  }
  return secret;
}

/**
 * Create a signed token for a user.
 * `sub` (subject) is the standard JWT claim for "who this token is about".
 */
function signToken(user) {
  return jwt.sign({ role: user.role }, getSecret(), {
    subject: user._id.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

/**
 * Verify a token's signature and expiry and return its payload.
 * Throws if the token is invalid, tampered with, or expired.
 */
function verifyToken(token) {
  return jwt.verify(token, getSecret());
}

module.exports = { signToken, verifyToken };