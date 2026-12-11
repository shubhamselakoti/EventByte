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
const { parseOrThrow } = require('../utils/validation');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      // Express 5 leaves req.body undefined when no body was sent
      const data = parseOrThrow(schema, req[source] ?? {});

      if (source === 'query') {
        req.validatedQuery = data;
      } else {
        req.body = data;
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = validate;