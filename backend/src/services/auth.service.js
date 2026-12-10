/**
 * Authentication business logic.
 * Services contain the rules; they know nothing about HTTP (req/res).
 */
const bcrypt = require('bcryptjs');
const User = require('../models/User');

/**
 * bcrypt cost factor: each +1 doubles the hashing time.
 * 10 is a widely used balance between security and speed.
 */
const SALT_ROUNDS = 10;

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

/** Create a new user account with a hashed password and return its public representation. */
async function registerUser({ name, email, password }) {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hashedPassword });
  return toPublicUser(user);
}

module.exports = { registerUser };