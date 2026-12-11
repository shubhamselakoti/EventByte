/**
 * Event endpoints. Each function returns just the data the app needs.
 */
import { api } from './api';

export const eventsApi = {
  /**
   * Search upcoming events. Every filter is optional:
   * { name, venue, category, dateFrom, dateTo, minPrice, maxPrice, page, limit }.
   * Resolves to { events, pagination: { page, limit, total, totalPages } }.
   */
  async search(filters = {}) {
    const { data } = await api.get('/events/search', { params: filters });
    return { events: data.events, pagination: data.pagination };
  },

  /** Fetch one event by id. */
  async get(id) {
    const { data } = await api.get(`/events/${id}`);
    return data.event;
  },

  /** Book `tickets` tickets for an event. Resolves to the new booking. */
  async book(id, tickets) {
    const { data } = await api.post(`/events/${id}/book`, { tickets });
    return data.booking;
  },
};