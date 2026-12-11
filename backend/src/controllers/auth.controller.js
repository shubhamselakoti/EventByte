/**
 * Auth controller: translates HTTP requests into service calls
 * and service results into HTTP responses.
 */
const authService = require('../services/auth.service');

async function register(req, res) {
  const user = await authService.registerUser(req.body);
  res.status(201).json({ user });
}

async function login(req, res) {
  const { token, user } = await authService.loginUser(req.body);
  res.status(200).json({ token, user });
}

/** Return the user attached to the request by the authenticate middleware. */
async function me(req, res) {
  res.status(200).json({ user: req.user });
}

module.exports = { register, login, me };