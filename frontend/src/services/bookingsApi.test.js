import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api } from './api';
import { bookingsApi } from './bookingsApi';

// Replace the real HTTP client so we only check which endpoint each function calls
vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

describe('bookingsApi', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('listMine gets /bookings/me and returns the bookings', async () => {
    api.get.mockResolvedValue({ data: { bookings: [{ id: 'b1' }, { id: 'b2' }] } });

    const bookings = await bookingsApi.listMine();

    expect(api.get).toHaveBeenCalledWith('/bookings/me');
    expect(bookings).toEqual([{ id: 'b1' }, { id: 'b2' }]);
  });

  it('cancel posts to /bookings/:id/cancel and returns the updated booking', async () => {
    api.post.mockResolvedValue({ data: { booking: { id: 'b1', status: 'cancelled' } } });

    const booking = await bookingsApi.cancel('b1');

    expect(api.post).toHaveBeenCalledWith('/bookings/b1/cancel');
    expect(booking).toEqual({ id: 'b1', status: 'cancelled' });
  });
});