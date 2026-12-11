/**
 * Event controller: translates HTTP requests into service calls
 * and service results into HTTP responses.
 */
const eventService = require('../services/event.service');
const AppError = require('../utils/AppError');

async function create(req, res) {
  const event = await eventService.createEvent(req.body);
  res.status(201).json({ event });
}

async function list(req, res) {
  const events = await eventService.listUpcomingEvents();
  res.status(200).json({ events });
}

async function search(req, res) {
  // Past events are for admins only; the route is open to every logged-in user, so check here
  if (req.validatedQuery.includePast && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Only admins can list past events');
  }
  const { events, pagination } = await eventService.searchEvents(req.validatedQuery);
  res.status(200).json({ events, pagination });
}

async function get(req, res) {
  const event = await eventService.getEvent(req.params.id);
  res.status(200).json({ event });
}

async function update(req, res) {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.status(200).json({ event });
}

async function remove(req, res) {
  await eventService.deleteEvent(req.params.id);
  res.status(204).end();
}

async function addSeats(req, res) {
  const event = await eventService.addSeats(req.params.id, req.body.seats);
  res.status(200).json({ event });
}

module.exports = { create, list, search, get, update, remove, addSeats };