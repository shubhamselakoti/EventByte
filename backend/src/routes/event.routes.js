/**
 * Routes for /api/events.
 * Every event endpoint requires a logged-in user; changes require an admin.
 */
const { Router } = require('express');
const eventController = require('../controllers/event.controller');
const bookingController = require('../controllers/booking.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const {
  createEventSchema,
  updateEventSchema,
  searchEventsQuerySchema,
  addSeatsSchema,
} = require('../validators/event.validators');
const { bookTicketsSchema } = require('../validators/booking.validators');

const router = Router();

router.use(authenticate);
router.get('/', eventController.list);
router.get('/search', validate(searchEventsQuerySchema, 'query'), eventController.search);
// Keep /search above /:id, or Express would treat the word "search" as an event id
router.get('/:id', eventController.get);
router.post('/', authorize('admin'), validate(createEventSchema), eventController.create);
router.put('/:id', authorize('admin'), validate(updateEventSchema), eventController.update);
router.delete('/:id', authorize('admin'), eventController.remove);
router.post('/:id/add-seats', authorize('admin'), validate(addSeatsSchema), eventController.addSeats);

// Any logged-in user (including admins) can book tickets
router.post('/:id/book', validate(bookTicketsSchema), bookingController.book);
module.exports = router;