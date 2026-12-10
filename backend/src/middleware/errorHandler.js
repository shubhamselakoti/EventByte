/**
 * Central error handler: the single place that turns errors into HTTP responses.
 *
 * Express recognises error-handling middleware by its four parameters, so
 * `_next` must stay in the signature even though it is unused.
 */
const AppError = require('../utils/AppError');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const body = { code: err.code, message: err.message };
    if (err.details) {
      body.details = err.details;
    }
    return res.status(err.statusCode).json({ error: body });
  }

  // Unexpected error: log the real cause for developers,
  // but never leak internals (stack traces, DB messages) to clients.
  console.error(err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
}

module.exports = errorHandler;