/**
 * Event controller: translates HTTP requests into service calls
 * and service results into HTTP responses.
 */
const eventService = require('../services/event.service');

async function create(req, res) {
  const event = await eventService.createEvent(req.body);
  res.status(201).json({ event });
}

module.exports = { create };