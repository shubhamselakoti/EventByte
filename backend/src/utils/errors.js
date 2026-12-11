/**
 * Errors shared by more than one service.
 */
const AppError = require('./AppError');

/** The error for an id that matches no event. */
function eventNotFound() {
  return new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
}

module.exports = { eventNotFound };