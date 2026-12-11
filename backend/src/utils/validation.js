/**
 * Validation helpers shared by the validate middleware and by code that
 * receives input without going through HTTP (such as the create-admin script).
 */
const AppError = require('./AppError');

/**
 * Turn one Zod issue into { field, message } entries. A "strict" schema reports
 * all unknown fields in a single issue, so it is split into one entry per field.
 */
function toErrorDetails(issue) {
  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((key) => ({ field: key, message: issue.message }));
  }
  return [{ field: issue.path.join('.'), message: issue.message }];
}

/** Check `data` against a Zod schema; return the cleaned data or throw a 400 AppError. */
function parseOrThrow(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.flatMap(toErrorDetails);
    throw new AppError(400, 'VALIDATION_ERROR', 'Validation failed', details);
  }
  return result.data;
}

module.exports = { parseOrThrow };