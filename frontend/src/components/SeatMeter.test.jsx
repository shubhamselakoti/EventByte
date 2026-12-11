import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SeatMeter } from './SeatMeter';

/** How many of the meter's ten segments are filled. */
function filledSegments() {
  return screen.getByRole('img').querySelectorAll('[data-filled="true"]').length;
}

describe('SeatMeter', () => {
  it('describes the seats for screen readers', () => {
    render(<SeatMeter availableSeats={50} totalSeats={100} />);

    expect(screen.getByRole('img', { name: '50 of 100 seats available' })).toBeInTheDocument();
  });

  it.each([
    [100, 100, 10],
    [50, 100, 5],
    [26, 100, 3],
    [1, 100, 1],
    [0, 100, 0],
  ])('fills the right share of ten segments for %s of %s seats', (available, total, filled) => {
    render(<SeatMeter availableSeats={available} totalSeats={total} />);

    expect(filledSegments()).toBe(filled);
  });

  it('always shows at least one segment while any seat is left', () => {
    render(<SeatMeter availableSeats={1} totalSeats={5000} />);

    expect(filledSegments()).toBe(1);
  });
});