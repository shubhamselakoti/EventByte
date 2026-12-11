import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api } from './api';
import { eventsApi } from './eventsApi';

// Replace the real HTTP client so we only check which endpoint each function calls
vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

describe('eventsApi', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('search gets /events/search with the filters and returns the events and paging info', async () => {
    const pagination = { page: 2, limit: 9, total: 12, totalPages: 2 };
    api.get.mockResolvedValue({ data: { events: [{ id: '1' }], pagination } });
    const filters = { name: 'rock', category: 'concert', page: 2, limit: 9 };

    const result = await eventsApi.search(filters);

    expect(api.get).toHaveBeenCalledWith('/events/search', { params: filters });
    expect(result).toEqual({ events: [{ id: '1' }], pagination });
  });

  it('get fetches one event by id', async () => {
    api.get.mockResolvedValue({ data: { event: { id: 'abc', name: 'Rock Night' } } });

    const event = await eventsApi.get('abc');

    expect(api.get).toHaveBeenCalledWith('/events/abc');
    expect(event).toEqual({ id: 'abc', name: 'Rock Night' });
  });

  it('book posts the number of tickets to /events/:id/book and returns the booking', async () => {
    api.post.mockResolvedValue({ data: { booking: { id: 'b1', tickets: 2, totalPrice: 3000 } } });

    const booking = await eventsApi.book('abc', 2);

    expect(api.post).toHaveBeenCalledWith('/events/abc/book', { tickets: 2 });
    expect(booking).toEqual({ id: 'b1', tickets: 2, totalPrice: 3000 });
  });

  describe('admin functions', () => {
    it('create posts the event to /events and returns the new event', async () => {
      api.post.mockResolvedValue({ data: { event: { id: 'new1', name: 'Rock Night' } } });
      const payload = { eventCode: 'ROCK', name: 'Rock Night', totalSeats: 100 };

      const event = await eventsApi.create(payload);

      expect(api.post).toHaveBeenCalledWith('/events', payload);
      expect(event).toEqual({ id: 'new1', name: 'Rock Night' });
    });

    it('update puts the changes to /events/:id and returns the updated event', async () => {
      api.put.mockResolvedValue({ data: { event: { id: 'abc', name: 'Renamed' } } });

      const event = await eventsApi.update('abc', { name: 'Renamed' });

      expect(api.put).toHaveBeenCalledWith('/events/abc', { name: 'Renamed' });
      expect(event).toEqual({ id: 'abc', name: 'Renamed' });
    });

    it('remove deletes /events/:id', async () => {
      api.delete.mockResolvedValue({ status: 204 });

      await eventsApi.remove('abc');

      expect(api.delete).toHaveBeenCalledWith('/events/abc');
    });

    it('addSeats posts the number of seats to /events/:id/add-seats and returns the updated event', async () => {
      api.post.mockResolvedValue({ data: { event: { id: 'abc', totalSeats: 150, availableSeats: 150 } } });

      const event = await eventsApi.addSeats('abc', 50);

      expect(api.post).toHaveBeenCalledWith('/events/abc/add-seats', { seats: 50 });
      expect(event).toEqual({ id: 'abc', totalSeats: 150, availableSeats: 150 });
    });
  });
});