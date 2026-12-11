import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api } from './api';
import { eventsApi } from './eventsApi';

// Replace the real HTTP client so we only check which endpoint each function calls
vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn() },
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
});