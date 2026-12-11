/**
 * Catch-all for URLs no route handled: answers in our standard JSON error format
 * instead of Express's default HTML page. Register it after all routes.
 */
const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `Cannot ${req.method} ${req.path}`));
}

module.exports = notFound;