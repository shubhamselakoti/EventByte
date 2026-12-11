import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MyBookingsPage } from './MyBookingsPage';
import { bookingsApi } from '../services/bookingsApi';
import { ApiError } from '../utils/ApiError';

// The network layer is replaced; these tests are about what the page does with the answers
vi.mock('../services/bookingsApi', () => ({ bookingsApi: { listMine: vi.fn(), cancel: vi.fn() } }));

const DAY_MS = 24 * 60 * 60 * 1000;

/** A booking for an event starting `daysAhead` days from now, so tests never go stale. */
function makeBooking(n, overrides = {}) {
  return {
    id: `b${n}`.padEnd(24, '0'),
    event: {
      id: `e${n}`,
      eventCode: `EVT-${n}`,
      name: `Event ${n}`,
      venue: `Venue ${n}`,
      date: new Date(Date.now() + (n + 10) * DAY_MS).toISOString(),
    },
    tickets: 2,
    ticketPrice: 1000,
    totalPrice: 2000,
    status: 'confirmed',
    bookedAt: new Date().toISOString(),
    ...overrides,
  };
}

function renderPage() {
  render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>
  );
}

/** The card (list item) for a booking, found by its event name. */
const cardFor = (eventName) => screen.getByRole('heading', { name: eventName }).closest('li');

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows a loading state, then the bookings', async () => {
    bookingsApi.listMine.mockResolvedValue([makeBooking(1), makeBooking(2)]);

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading your bookings');
    expect(await screen.findByRole('heading', { name: 'Event 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Event 2' })).toBeInTheDocument();
    expect(screen.getByText('2 bookings')).toBeInTheDocument();
  });

  it('uses the singular for a single booking', async () => {
    bookingsApi.listMine.mockResolvedValue([makeBooking(1)]);
    renderPage();
    expect(await screen.findByText('1 booking')).toBeInTheDocument();
  });

  it('invites the user to find an event when there are no bookings yet', async () => {
    bookingsApi.listMine.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByRole('heading', { name: 'No bookings yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/events');
  });

  it('shows what went wrong and lets the user try again', async () => {
    bookingsApi.listMine
      .mockRejectedValueOnce(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }))
      .mockResolvedValueOnce([makeBooking(1)]);

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Event 1' })).toBeInTheDocument();
  });

  describe('cancelling a booking', () => {
    /** Load two bookings and open the cancel dialog for Event 1. */
    async function openCancelDialogForEvent1() {
      bookingsApi.listMine.mockResolvedValue([makeBooking(1), makeBooking(2)]);
      renderPage();
      await screen.findByRole('heading', { name: 'Event 1' });
      await userEvent.click(within(cardFor('Event 1')).getByRole('button', { name: 'Cancel booking' }));
      return screen.getByRole('dialog', { name: 'Cancel this booking?' });
    }

    it('asks for confirmation first, naming the event, and does nothing until confirmed', async () => {
      const dialog = await openCancelDialogForEvent1();

      expect(within(dialog).getByText(/Event 1/)).toBeInTheDocument();
      expect(bookingsApi.cancel).not.toHaveBeenCalled();
    });

    it('keeps the booking when the user changes their mind', async () => {
      await openCancelDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(bookingsApi.cancel).not.toHaveBeenCalled();
      expect(within(cardFor('Event 1')).getByText('Confirmed')).toBeInTheDocument();
    });

    it('cancels the chosen booking only, and confirms it to the user', async () => {
      const cancelled = makeBooking(1, { status: 'cancelled' });
      bookingsApi.cancel.mockResolvedValue(cancelled);
      await openCancelDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));

      expect(bookingsApi.cancel).toHaveBeenCalledWith(cancelled.id);
      expect(await screen.findByText('Booking cancelled. Your tickets have been released.')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(within(cardFor('Event 1')).getByText('Cancelled')).toBeInTheDocument();
      expect(within(cardFor('Event 2')).getByText('Confirmed')).toBeInTheDocument();
      expect(within(cardFor('Event 1')).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    });

    it('shows progress while the cancellation is being made', async () => {
      bookingsApi.cancel.mockReturnValue(new Promise(() => {})); // never finishes
      await openCancelDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));

      expect(await screen.findByRole('button', { name: 'Cancelling…' })).toBeDisabled();
    });

    it('explains a failure inside the dialog and leaves the booking as it was', async () => {
      bookingsApi.cancel.mockRejectedValue(
        new ApiError({ status: 409, code: 'EVENT_ALREADY_STARTED', message: 'This event has already started' })
      );
      await openCancelDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started');
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }));
      expect(within(cardFor('Event 1')).getByText('Confirmed')).toBeInTheDocument();
    });
  });
});