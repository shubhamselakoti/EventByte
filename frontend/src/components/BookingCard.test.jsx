import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { BookingCard } from './BookingCard';
import { bookingReference } from '../utils/bookings';
import { formatEventDateTime } from '../utils/format';

const NOW = new Date('2027-01-01T00:00:00.000Z');

const booking = {
  id: '507f1f77bcf86cd799439011',
  event: {
    id: 'e1',
    eventCode: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'City Arena',
    date: '2027-03-14T14:00:00.000Z',
  },
  tickets: 2,
  ticketPrice: 1500,
  totalPrice: 3000,
  status: 'confirmed',
  bookedAt: '2026-12-20T10:00:00.000Z',
};

function renderCard(overrides = {}, now = NOW) {
  const onCancel = vi.fn();
  render(
    <MemoryRouter>
      <BookingCard booking={{ ...booking, ...overrides }} onCancel={onCancel} now={now} />
    </MemoryRouter>
  );
  return { onCancel };
}

describe('BookingCard', () => {
  it('shows the event, tickets, total, reference and status', () => {
    renderCard();

    expect(screen.getByRole('link', { name: 'Rock Night' })).toHaveAttribute('href', '/events/e1');
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText(formatEventDateTime(booking.event.date))).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹3,000')).toBeInTheDocument();
    expect(screen.getByText(bookingReference(booking.id))).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('uses the singular for a single ticket', () => {
    renderCard({ tickets: 1, totalPrice: 1500 });

    expect(screen.getByText('1 ticket')).toBeInTheDocument();
  });

  it('lets the user cancel a confirmed booking for an event that has not started', async () => {
    const { onCancel } = renderCard();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));

    expect(onCancel).toHaveBeenCalledWith(expect.objectContaining({ id: booking.id }));
  });

  it('shows a cancelled booking as cancelled, with no way to cancel it again', () => {
    renderCard({ status: 'cancelled' });

    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
  });

  it('offers no cancel button once the event has started, and says why', () => {
    renderCard({}, new Date('2027-03-15T00:00:00.000Z'));

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(screen.getByText('This event has started, so the booking can no longer be cancelled.')).toBeInTheDocument();
  });

  it('copes with an event that has since been removed', () => {
    renderCard({ status: 'cancelled', event: null });

    expect(screen.getByText('This event has been removed')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});