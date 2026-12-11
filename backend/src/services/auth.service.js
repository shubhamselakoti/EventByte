/**
 * Authentication business logic.
 * Services contain the rules; they know nothing about HTTP (req/res).
 */
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { isDuplicateKeyError } = require('../utils/mongoErrors');
const { signToken } = require('../utils/token');
const toPublicUser = require('../utils/toPublicUser');
const { parseOrThrow } = require('../utils/validation');
const { registerSchema } = require('../validators/auth.validators');

/**
 * bcrypt cost factor: each +1 doubles the hashing time.
 * 10 is a widely used balance between security and speed.
 */
const SALT_ROUNDS = 10;

/**
 * Create a user with the given role and return their public representation.
 * Throws a 409 AppError if the email is already registered.
 */
async function createUser({ name, email, password, role }) {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await User.create({ name, email, password: hashedPassword, role });
    return toPublicUser(user);
  } catch (err) {
    // The unique index on email is the single source of truth for duplicates.
    // Relying on it (instead of "check, then insert") is race-free.
    if (isDuplicateKeyError(err)) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
    }
    throw err;
  }
}

/**
 * Public self-registration: always creates a normal user. Only name, email and
 * password are read, so a client can never choose its own role.
 */
async function registerUser({ name, email, password }) {
  return createUser({ name, email, password, role: 'user' });
}

/**
 * Create an admin account. Not reachable through the API: it is meant for a
 * trusted operator running the create-admin script. Details are validated with
 * the same rules as registration.
 */
async function createAdmin(details) {
  const { name, email, password } = parseOrThrow(registerSchema, details);
  return createUser({ name, email, password, role: 'admin' });
}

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

module.exports = { registerUser, createAdmin, loginUser };