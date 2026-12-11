/**
 * Request validation middleware.
 *
 * Usage:
 *   router.post('/path', validate(bodySchema), controller)          // checks req.body
 *   router.get('/path', validate(querySchema, 'query'), controller) // checks req.query
 *
 * On success the schema's cleaned output replaces req.body, or is stored on
 * req.validatedQuery (Express 5 makes req.query read-only), so later layers
 * only ever see valid, normalised data. On failure, a 400 AppError listing
 * every invalid field is passed to the error handler.
 */
const AppError = require('../utils/AppError');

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

function validate(schema, source = 'body') {
  return (req, res, next) => {
    // Express 5 leaves req.body undefined when no body was sent
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      const details = result.error.issues.flatMap(toErrorDetails);
      return next(new AppError(400, 'VALIDATION_ERROR', 'Validation failed', details));
    }

    if (source === 'query') {
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }
    return next();
  };
}

module.exports = validate;