/**
 * Authentication business logic.
 * Services contain the rules; they know nothing about HTTP (req/res).
 */
const User = require('../models/User');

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

/** Create a new user account and return its public representation. */
async function registerUser({ name, email, password }) {
  const user = await User.create({ name, email, password });
  return toPublicUser(user);
}

module.exports = { registerUser };