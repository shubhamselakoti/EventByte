/**
 * Routes for /api/bookings. Every booking endpoint requires a logged-in user.
 * (Booking itself lives at POST /api/events/:id/book, as the assessment specifies.)
 */
const { Router } = require('express');
const bookingController = require('../controllers/booking.controller');
const authenticate = require('../middleware/authenticate');

const router = Router();

router.use(authenticate);

router.get('/me', bookingController.listMine);
router.post('/:id/cancel', bookingController.cancel);

module.exports = router;