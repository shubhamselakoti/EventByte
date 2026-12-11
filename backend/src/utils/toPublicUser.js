/**
 * Convert a user document into the safe shape we send to clients.
 * Picking fields explicitly means the password can never leak by accident.
 * Shared by the auth service and the authenticate middleware.
 */
function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

module.exports = toPublicUser;