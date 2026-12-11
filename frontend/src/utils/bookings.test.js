import { describe, it, expect } from 'vitest';
import { canCancel, bookingReference } from './bookings';

const NOW = new Date('2027-01-01T00:00:00.000Z');

const booking = (overrides = {}) => ({
  id: '507f1f77bcf86cd799439011',
  status: 'confirmed',
  event: { id: 'e1', date: '2027-03-14T14:00:00.000Z' },
  ...overrides,
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking for an event that has not started', () => {
    expect(canCancel(booking(), NOW)).toBe(true);
  });

  it('does not allow cancelling a booking that is already cancelled', () => {
    expect(canCancel(booking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    expect(canCancel(booking(), new Date('2027-03-14T14:00:00.000Z'))).toBe(false);
    expect(canCancel(booking(), new Date('2027-04-01T00:00:00.000Z'))).toBe(false);
  });

  it('does not allow cancelling when the event no longer exists', () => {
    expect(canCancel(booking({ event: null }), NOW)).toBe(false);
  });
});

describe('bookingReference', () => {
  it('shows the last 8 characters of the id in capitals, as a short reference', () => {
    expect(bookingReference('507f1f77bcf86cd799439011')).toBe('99439011');
    expect(bookingReference('abcdef0123456789abcdef01')).toBe('ABCDEF01');
  });
});