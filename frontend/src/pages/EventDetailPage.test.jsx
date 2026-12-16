import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { EventDetailPage } from './EventDetailPage';
import { eventsApi } from '../services/eventsApi';
import { ApiError } from '../utils/ApiError';
import { formatEventDateTime } from '../utils/format';

// The network layer is replaced; these tests are about what the page does with the answers
vi.mock('../services/eventsApi', () => ({ eventsApi: { search: vi.fn(), get: vi.fn(), book: vi.fn() } }));

const DAY_MS = 24 * 60 * 60 * 1000;

/** An event that starts `daysAhead` days from now (negative for the past), so tests never go stale. */
function makeEvent(overrides = {}) {
  return {
    id: 'e1',
    eventCode: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    date: new Date(Date.now() + 20 * DAY_MS).toISOString(),
    ticketPrice: 1500,
    totalSeats: 100,
    availableSeats: 50,
    ...overrides,
  };
}

/** Stands in for the confirmation page: shows which booking it was sent. */
function ConfirmationProbe() {
  const location = useLocation();
  return <p>Confirmed booking {location.state?.booking?.id}</p>;
}

function renderPage(id = 'e1') {
  render(
    <MemoryRouter initialEntries={[`/events/${id}`]}>
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
        <Route path="/events" element={<p>Events list page</p>} />
        <Route path="/booking-confirmed" element={<ConfirmationProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

/** The total price shown in the booking panel. */
const total = () => screen.getByTestId('booking-total');

describe('EventDetailPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows a loading state, then everything about the event', async () => {
    const event = makeEvent();
    eventsApi.get.mockResolvedValue(event);

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading event');
    expect(await screen.findByRole('heading', { level: 1, name: 'Rock Night' })).toBeInTheDocument();
    expect(eventsApi.get).toHaveBeenCalledWith('e1');
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('Concert')).toBeInTheDocument();
    expect(screen.getByText(formatEventDateTime(event.date))).toBeInTheDocument();
    expect(screen.getByText('₹1,500 each')).toBeInTheDocument();
    expect(screen.getByText('50 seats left')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/events');
  });

  describe('choosing tickets', () => {
    it('starts with one ticket and updates the total as the number changes', async () => {
      eventsApi.get.mockResolvedValue(makeEvent());
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      expect(total()).toHaveTextContent('₹1,500');

      await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));
      await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));

      expect(total()).toHaveTextContent('₹4,500');
      expect(screen.getByRole('group', { name: 'Tickets' })).toHaveTextContent('3');
    });

    it('does not allow more tickets than there are seats', async () => {
      eventsApi.get.mockResolvedValue(makeEvent({ availableSeats: 2 }));
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));

      expect(screen.getByRole('group', { name: 'Tickets' })).toHaveTextContent('2');
      expect(screen.getByRole('button', { name: 'Add one ticket' })).toBeDisabled();
    });

    it('does not allow more than 5 tickets per person, even when more seats are left', async () => {
      eventsApi.get.mockResolvedValue(makeEvent({ availableSeats: 50 }));
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      for (let i = 0; i < 6; i += 1) {
        await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));
      }

      expect(screen.getByRole('group', { name: 'Tickets' })).toHaveTextContent('5');
      expect(screen.getByRole('button', { name: 'Add one ticket' })).toBeDisabled();
      expect(total()).toHaveTextContent('₹7,500');
    });

    it('tells the user about the 5-ticket limit', async () => {
      eventsApi.get.mockResolvedValue(makeEvent());
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      expect(screen.getByText('Up to 5 tickets per person for this event.')).toBeInTheDocument();
    });

    it('shows a free event as free', async () => {
      eventsApi.get.mockResolvedValue(makeEvent({ ticketPrice: 0 }));
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      expect(total()).toHaveTextContent('Free');
    });
  });

  describe('booking', () => {
    it('books the chosen number of tickets and goes to the confirmation', async () => {
      eventsApi.get.mockResolvedValue(makeEvent());
      eventsApi.book.mockResolvedValue({ id: 'b1', tickets: 2, totalPrice: 3000 });
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));
      await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));

      expect(eventsApi.book).toHaveBeenCalledWith('e1', 2);
      expect(await screen.findByText('Confirmed booking b1')).toBeInTheDocument();
    });

    it('shows progress and blocks changes while the booking is being made', async () => {
      eventsApi.get.mockResolvedValue(makeEvent());
      eventsApi.book.mockReturnValue(new Promise(() => {})); // never finishes
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));

      expect(await screen.findByRole('button', { name: 'Booking…' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Add one ticket' })).toBeDisabled();
    });

    it('explains it when someone else took the seats first, and shows the seats that are really left', async () => {
      eventsApi.get
        .mockResolvedValueOnce(makeEvent({ availableSeats: 5 }))
        .mockResolvedValueOnce(makeEvent({ availableSeats: 1 }));
      eventsApi.book.mockRejectedValue(
        new ApiError({
          status: 409,
          code: 'NOT_ENOUGH_SEATS',
          message: 'Cannot book 3 tickets: only 1 seats are left',
        })
      );
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });
      await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));
      await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));

      await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot book 3 tickets: only 1 seats are left');
      expect(await screen.findByText('Only 1 seat left')).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Tickets' })).toHaveTextContent('1');
      expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled();
      expect(eventsApi.get).toHaveBeenCalledTimes(2);
    });

    it('explains it when the user already holds too many tickets for the event, without reloading it', async () => {
      eventsApi.get.mockResolvedValue(makeEvent());
      eventsApi.book.mockRejectedValue(
        new ApiError({
          status: 409,
          code: 'TICKET_LIMIT_EXCEEDED',
          message: 'You can book at most 5 tickets per event, and you already have 5.',
        })
      );
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'You can book at most 5 tickets per event, and you already have 5.'
      );
      expect(screen.getByRole('link', { name: 'See my bookings' })).toHaveAttribute('href', '/my-bookings');
      expect(eventsApi.get).toHaveBeenCalledTimes(1);
    });

    it('shows any other booking problem and lets the user try again', async () => {
      eventsApi.get.mockResolvedValue(makeEvent());
      eventsApi.book.mockRejectedValue(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }));
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
      expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled();
    });
  });

  describe('when the event cannot be booked', () => {
    it('disables booking for a sold-out event and says why', async () => {
      eventsApi.get.mockResolvedValue(makeEvent({ availableSeats: 0 }));
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
      expect(screen.getByText('There are no seats left for this event.')).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Tickets' })).not.toBeInTheDocument();
        expect(screen.queryByTestId('booking-total')).not.toBeInTheDocument();
    });

    it('disables booking for an event that has already started and says why', async () => {
      eventsApi.get.mockResolvedValue(makeEvent({ date: new Date(Date.now() - DAY_MS).toISOString() }));
      renderPage();
      await screen.findByRole('heading', { name: 'Rock Night' });

      expect(screen.getByRole('button', { name: 'Already started' })).toBeDisabled();
      expect(screen.getByText('This event has already started, so it can no longer be booked.')).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Tickets' })).not.toBeInTheDocument();
            expect(screen.queryByTestId('booking-total')).not.toBeInTheDocument();
    });
  });

  describe('when the event cannot be loaded', () => {
    it('says so when the event does not exist, with a way back', async () => {
      eventsApi.get.mockRejectedValue(
        new ApiError({ status: 404, code: 'EVENT_NOT_FOUND', message: 'Event not found' })
      );

      renderPage('missing');

      expect(await screen.findByRole('heading', { name: 'Event not found' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/events');
    });

    it('shows other problems with a Try again button', async () => {
      eventsApi.get
        .mockRejectedValueOnce(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }))
        .mockResolvedValueOnce(makeEvent());

      renderPage();

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');

      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

      expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    });
  });
});