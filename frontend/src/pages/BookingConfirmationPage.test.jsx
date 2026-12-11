import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { BookingConfirmationPage } from './BookingConfirmationPage';
import { bookingReference } from '../utils/bookings';
import { formatEventDateTime } from '../utils/format';

const booking = {
  id: '507f1f77bcf86cd799439011',
  event: {
    id: 'e1',
    eventCode: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'City Arena',
    date: '2027-03-14T14:00:00.000Z',
  },
  tickets: 3,
  ticketPrice: 1500,
  totalPrice: 4500,
  status: 'confirmed',
  bookedAt: '2027-01-01T10:00:00.000Z',
};

/** Render the page as if the booking form had just sent the visitor here (state = the booking). */
function renderPage(state) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/booking-confirmed', state }]}>
      <Routes>
        <Route path="/booking-confirmed" element={<BookingConfirmationPage />} />
        <Route path="/my-bookings" element={<p>My bookings page</p>} />
        <Route path="/events" element={<p>Events page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('BookingConfirmationPage', () => {
  it('confirms the booking with its event, tickets, total and reference', () => {
    renderPage({ booking });

    expect(screen.getByRole('heading', { level: 1, name: 'Booking confirmed' })).toBeInTheDocument();
    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText(formatEventDateTime(booking.event.date))).toBeInTheDocument();
    expect(screen.getByText('3 tickets')).toBeInTheDocument();
    expect(screen.getByText('₹4,500')).toBeInTheDocument();
    expect(screen.getByText(bookingReference(booking.id))).toBeInTheDocument();
  });

  it('uses the singular for a single ticket', () => {
    renderPage({ booking: { ...booking, tickets: 1, totalPrice: 1500 } });

    expect(screen.getByText('1 ticket')).toBeInTheDocument();
  });

  it('offers to see all bookings or keep browsing', () => {
    renderPage({ booking });

    expect(screen.getByRole('link', { name: 'View my bookings' })).toHaveAttribute('href', '/my-bookings');
    expect(screen.getByRole('link', { name: 'Browse more events' })).toHaveAttribute('href', '/events');
  });

  it('sends a visitor who arrives without a booking (for example by typing the address) to their bookings', () => {
    renderPage(undefined);

    expect(screen.getByText('My bookings page')).toBeInTheDocument();
  });
});