/**
 * Helpers for recognising MongoDB errors.
 */

/** MongoDB's error code when a write violates a unique index. */
const DUPLICATE_KEY_ERROR_CODE = 11000;

/** True if `err` means a unique index rejected the write (e.g. a duplicate email or event code). */
function isDuplicateKeyError(err) {
  return err?.code === DUPLICATE_KEY_ERROR_CODE;
}

module.exports = { isDuplicateKeyError };