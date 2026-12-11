/**
 * An error returned by (or while calling) the backend API.
 *
 * The backend always answers errors as { error: { code, message, details? } };
 * this class carries those pieces so the UI never has to dig through axios errors.
 */
export class ApiError extends Error {
  /**
   * @param {object} fields
   * @param {number} [fields.status] HTTP status, or undefined if no response arrived
   * @param {string} fields.code Stable machine-readable code, e.g. 'VALIDATION_ERROR'
   * @param {string} fields.message Human-readable message, safe to show to users
   * @param {Array<{field: string, message: string}>} [fields.details] Per-field problems
   */
  constructor({ status, code, message, details }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}