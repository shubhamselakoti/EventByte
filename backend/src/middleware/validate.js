/**
 * Request-body validation middleware.
 *
 * Usage: router.post('/path', validate(someSchema), controller)
 * On success, req.body is replaced with the schema's cleaned output, so later
 * layers only ever see valid, normalised data. On failure, a 400 AppError
 * listing every invalid field is passed to the error handler.
 */
const AppError = require('../utils/AppError');

function validate(schema) {
  return (req, res, next) => {
    // Express 5 leaves req.body undefined when no body was sent
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(400, 'VALIDATION_ERROR', 'Validation failed', details));
    }

    req.body = result.data;
    return next();
  };
}

module.exports = validate;