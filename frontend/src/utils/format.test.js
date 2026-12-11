import { describe, it, expect } from 'vitest';
import {
  formatPrice,
  formatEventDay,
  formatEventTime,
  formatEventDateTime,
  describeAvailability,
} from './format';

const FUTURE = '2027-03-14T14:00:00.000Z'; // a Sunday, 2:00 pm UTC
const NOW = new Date('2027-01-01T00:00:00.000Z');

describe('formatPrice', () => {
  it.each([
    [1500, '₹1,500'],
    [1500.5, '₹1,500.50'],
    [125000, '₹1,25,000'],
    [99.99, '₹99.99'],
  ])('formats %s as %s', (amount, expected) => {
    expect(formatPrice(amount)).toBe(expected);
  });

  it('shows a price of zero as Free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('formatEventDay', () => {
  it('splits a date into the parts shown on a ticket stub', () => {
    expect(formatEventDay(FUTURE, 'UTC')).toEqual({ weekday: 'Sun', day: '14', month: 'Mar' });
  });
});

describe('formatEventTime', () => {
  it('gives just the time of day', () => {
    expect(formatEventTime(FUTURE, 'UTC')).toBe('2:00 pm');
  });

  it('uses the given time zone', () => {
    expect(formatEventTime(FUTURE, 'Asia/Kolkata')).toBe('7:30 pm');
  });
});

describe('formatEventDateTime', () => {
  it('gives the weekday, date and time in words', () => {
    expect(formatEventDateTime(FUTURE, 'UTC')).toBe('Sun, 14 Mar 2027, 2:00 pm');
  });

  it('uses the given time zone', () => {
    // 14:00 UTC is 7:30 pm in India (UTC+5:30)
    expect(formatEventDateTime(FUTURE, 'Asia/Kolkata')).toBe('Sun, 14 Mar 2027, 7:30 pm');
  });
});

describe('describeAvailability', () => {
  const event = (overrides) => ({ date: FUTURE, totalSeats: 100, availableSeats: 50, ...overrides });

  it('says how many seats are left', () => {
    expect(describeAvailability(event(), NOW)).toEqual({ status: 'available', label: '50 seats left' });
  });

  it('uses the singular for one seat', () => {
    expect(describeAvailability(event({ availableSeats: 1 }), NOW)).toEqual({
      status: 'low',
      label: 'Only 1 seat left',
    });
  });

  it('warns when seats are running low, by count or by share of the venue', () => {
    expect(describeAvailability(event({ availableSeats: 5 }), NOW)).toEqual({
      status: 'low',
      label: 'Only 5 seats left',
    });
    expect(describeAvailability(event({ totalSeats: 1000, availableSeats: 90 }), NOW)).toEqual({
      status: 'low',
      label: 'Only 90 seats left',
    });
  });

  it('says sold out when no seats remain', () => {
    expect(describeAvailability(event({ availableSeats: 0 }), NOW)).toEqual({
      status: 'sold-out',
      label: 'Sold out',
    });
  });

  it('says the event has started once its time has passed, even if seats remain', () => {
    const later = new Date('2027-03-15T00:00:00.000Z');
    expect(describeAvailability(event(), later)).toEqual({ status: 'started', label: 'Already started' });
  });

  it('treats the exact start time as started', () => {
    expect(describeAvailability(event(), new Date(FUTURE)).status).toBe('started');
  });
});