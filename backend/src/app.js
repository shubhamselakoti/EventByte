/**
 * Express application.
 * Exported without calling listen() so Supertest can use it directly in tests.
 * The HTTP server and the real database connection live in server.js.
 */
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const bookingRoutes = require('./routes/booking.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Only the frontend's own origin may call the API from a browser. Giving cors a list
// (rather than a single string) makes it answer only origins that are on the list.
// Browsers send origins without a trailing slash, so one pasted into CLIENT_URL is removed.
const clientOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
app.use(cors({ origin: [clientOrigin] }));
app.use(express.json()); // parse JSON request bodies

// Public "is the server up?" check, used by the hosting platform and for quick manual checks
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// These must come after all routes: first turn unmatched URLs into 404 errors,
// then let the error handler answer every error in one consistent format
app.use(notFound);
app.use(errorHandler);

module.exports = app;