/**
 * Express application.
 * Exported without calling listen() so Supertest can use it directly in tests.
 * The HTTP server and the real database connection live in server.js (added later).
 */
const express = require('express');
const authRoutes = require('./routes/auth.routes');

const app = express();

app.use(express.json()); // parse JSON request bodies

app.use('/api/auth', authRoutes);

module.exports = app;