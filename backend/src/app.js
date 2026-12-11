/**
 * Express application.
 * Exported without calling listen() so Supertest can use it directly in tests.
 * The HTTP server and the real database connection live in server.js (added later).
 */
const express = require('express');
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const bookingRoutes = require('./routes/booking.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(express.json()); // parse JSON request bodies

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// Must be registered after all routes so it receives their errors
app.use(errorHandler);

module.exports = app;