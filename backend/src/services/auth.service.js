/**
 * Authentication business logic.
 * Services contain the rules; they know nothing about HTTP (req/res).
 */
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token');

/**
 * bcrypt cost factor: each +1 doubles the hashing time.
 * 10 is a widely used balance between security and speed.
 */
const SALT_ROUNDS = 10;

/** MongoDB's error code when an insert violates a unique index. */
const MONGO_DUPLICATE_KEY_ERROR = 11000;

/**
 * Convert a user document into the safe shape we send to clients.
 * Picking fields explicitly means the password can never leak by accident.
 */
function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Create a new user account with a hashed password and return its public representation.
 * Throws a 409 AppError if the email is already registered.
 */
async function registerUser({ name, email, password }) {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await User.create({ name, email, password: hashedPassword });
    return toPublicUser(user);
  } catch (err) {
    // The unique index on email is the single source of truth for duplicates.
    // Relying on it (instead of "check, then insert") is race-free.
    if (err.code === MONGO_DUPLICATE_KEY_ERROR) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
    }
    throw err;
  }
}

/**
 * Log a user in and return a signed token plus their public details.
 * NOTE: credentials are not checked yet; the next test cycle drives that.
 */
/**
 * Log a user in and return a signed token plus their public details.
 * Throws the same 401 for an unknown email and a wrong password, so the
 * response never reveals which emails are registered.
 */
async function loginUser({ email, password }) {
  const user = await User.findOne({ email });
  const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  return { token: signToken(user), user: toPublicUser(user) };
}

module.exports = { registerUser, loginUser, toPublicUser };