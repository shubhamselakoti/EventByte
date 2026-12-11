/**
 * Express application.
 * Exported without calling listen() so Supertest can use it directly in tests.
 * The HTTP server and the real database connection live in server.js.
 */
const express = require('express');
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const bookingRoutes = require('./routes/booking.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json()); // parse JSON request bodies

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// These must come after all routes: first turn unmatched URLs into 404 errors,
// then let the error handler answer every error in one consistent format
app.use(notFound);
app.use(errorHandler);

module.exports = app;