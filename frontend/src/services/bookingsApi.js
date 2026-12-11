/**
 * Booking endpoints. (Booking itself is eventsApi.book, because the API places it under the event.)
 */
import { api } from './api';

export const bookingsApi = {
  /** The logged-in user's bookings, newest first. */
  async listMine() {
    const { data } = await api.get('/bookings/me');
    return data.bookings;
  },

  /** Cancel one of the user's bookings. Resolves to the updated booking. */
  async cancel(id) {
    const { data } = await api.post(`/bookings/${id}/cancel`);
    return data.booking;
  },
};