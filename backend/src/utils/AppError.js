/**
 * An expected, client-facing error (bad input, not found, forbidden, ...).
 *
 * Throw or pass an AppError anywhere in the request pipeline; the central
 * error handler turns it into a consistent JSON response:
 *   { error: { code, message, details? } }
 * Anything that is NOT an AppError is treated as an unexpected 500.
 */
class AppError extends Error {
  /**
   * @param {number} statusCode HTTP status to send, e.g. 400
   * @param {string} code Stable machine-readable code, e.g. 'VALIDATION_ERROR'
   * @param {string} message Human-readable summary
   * @param {Array<{field: string, message: string}>} [details] Per-field problems
   */
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

module.exports = AppError;