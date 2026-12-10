/**
 * Auth controller: translates HTTP requests into service calls
 * and service results into HTTP responses.
 */
const authService = require('../services/auth.service');

async function register(req, res) {
  const user = await authService.registerUser(req.body);
  res.status(201).json({ user });
}

module.exports = { register };