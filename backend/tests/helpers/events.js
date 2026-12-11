/**
 * Shared test data and request helpers for event tests.
 */
const request = require('supertest');
const app = require('../../src/app');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** A date `days` from now (negative for the past), as an ISO string. */
function daysFromNow(days) {
  return new Date(Date.now() + days * ONE_DAY_MS).toISOString();
}

/** An event payload that passes all validation rules; the date is 30 days ahead. */
function validEvent(overrides = {}) {
  return {
    eventCode: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    date: daysFromNow(30),
    ticketPrice: 1500,
    totalSeats: 100,
    ...overrides,
  };
}

/**
 * Send POST /api/events as the holder of `token` (omit token for an anonymous request).
 * Setting a field to `undefined` in overrides removes it from the request.
 */
function createEvent(token, overrides = {}) {
  const req = request(app).post('/api/events');
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send(validEvent(overrides));
}

module.exports = { daysFromNow, validEvent, createEvent };