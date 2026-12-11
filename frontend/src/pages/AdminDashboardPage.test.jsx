import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AdminDashboardPage } from './AdminDashboardPage';
import { eventsApi } from '../services/eventsApi';
import { ApiError } from '../utils/ApiError';

// The network layer is replaced; these tests are about what the dashboard does with the answers
vi.mock('../services/eventsApi', () => ({
  eventsApi: { search: vi.fn(), remove: vi.fn(), addSeats: vi.fn(), get: vi.fn() },
}));

const DAY_MS = 24 * 60 * 60 * 1000;

/** An event starting `n` days from now (negative for the past), so tests never go stale. */
function makeEvent(n, overrides = {}) {
  return {
    id: `e${n}`,
    eventCode: `EVT-${n}`,
    name: `Event ${n}`,
    venue: `Venue ${n}`,
    category: 'concert',
    date: new Date(Date.now() + (n + 20) * DAY_MS).toISOString(),
    ticketPrice: 1500,
    totalSeats: 100,
    availableSeats: 60,
    ...overrides,
  };
}

function apiPage(events, { page = 1, total = events.length, limit = 10 } = {}) {
  return {
    events,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="address">{location.search}</p>;
}

function renderPage(state) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/admin', state }]}>
      <Routes>
        <Route
          path="/admin"
          element={
            <>
              <AdminDashboardPage />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

/** The table row for an event, found by its name. */
const rowFor = (name) => screen.getByText(name).closest('tr');

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('loads every event, including past ones, and lists them', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1), makeEvent(2), makeEvent(3)]));

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading events');
    expect(await screen.findByText('Event 1')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith({ includePast: true, page: 1, limit: 10 });
    expect(screen.getByRole('heading', { level: 1, name: 'Manage events' })).toBeInTheDocument();
    expect(screen.getByText('3 events')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create event' })).toHaveAttribute('href', '/admin/events/new');
  });

  it('shows each event with its code, venue, price and seats', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
    renderPage();
    await screen.findByText('Event 1');

    const row = within(rowFor('Event 1'));
    expect(row.getByText('EVT-1')).toBeInTheDocument();
    expect(row.getByText('Venue 1')).toBeInTheDocument();
    expect(row.getByText('₹1,500')).toBeInTheDocument();
    expect(row.getByText('60 of 100 left')).toBeInTheDocument();
  });

  it('labels each event as on sale, sold out or ended', async () => {
    eventsApi.search.mockResolvedValue(
      apiPage([
        makeEvent(1),
        makeEvent(2, { availableSeats: 0 }),
        makeEvent(3, { date: new Date(Date.now() - 5 * DAY_MS).toISOString() }),
      ])
    );
    renderPage();
    await screen.findByText('Event 1');

    expect(within(rowFor('Event 1')).getByText('On sale')).toBeInTheDocument();
    expect(within(rowFor('Event 2')).getByText('Sold out')).toBeInTheDocument();
    expect(within(rowFor('Event 3')).getByText('Ended')).toBeInTheDocument();
  });

  it('links each event to its edit form', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
    renderPage();
    await screen.findByText('Event 1');

    expect(screen.getByRole('link', { name: 'Edit Event 1' })).toHaveAttribute('href', '/admin/events/e1/edit');
  });

  it('shows the message left by the form that sent the admin here', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));

    renderPage({ notice: 'Event created.' });

    expect(await screen.findByText('Event created.')).toBeInTheDocument();
  });

  it('invites the admin to create the first event when there are none', async () => {
    eventsApi.search.mockResolvedValue(apiPage([]));

    renderPage();

    expect(await screen.findByRole('heading', { name: 'No events yet' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Create event' })[0]).toHaveAttribute('href', '/admin/events/new');
  });

  it('shows what went wrong and lets the admin try again', async () => {
    eventsApi.search
      .mockRejectedValueOnce(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }))
      .mockResolvedValueOnce(apiPage([makeEvent(1)]));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Event 1')).toBeInTheDocument();
  });

  it('pages through the events, keeping the page in the address', async () => {
    eventsApi.search
      .mockResolvedValueOnce(apiPage([makeEvent(1)], { page: 1, total: 15 }))
      .mockResolvedValueOnce(apiPage([makeEvent(11)], { page: 2, total: 15 }));
    renderPage();
    await screen.findByText('Event 1');

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('Event 11')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenLastCalledWith({ includePast: true, page: 2, limit: 10 });
    expect(screen.getByTestId('address')).toHaveTextContent('?page=2');
  });

  describe('deleting an event', () => {
    async function openDeleteDialogForEvent1() {
      eventsApi.search.mockResolvedValueOnce(apiPage([makeEvent(1), makeEvent(2)]));
      renderPage();
      await screen.findByText('Event 1');
      await userEvent.click(screen.getByRole('button', { name: 'Delete Event 1' }));
      return screen.getByRole('dialog', { name: 'Delete this event?' });
    }

    it('asks for confirmation first, naming the event, and does nothing until confirmed', async () => {
      const dialog = await openDeleteDialogForEvent1();

      expect(within(dialog).getByText(/Event 1/)).toBeInTheDocument();
      expect(eventsApi.remove).not.toHaveBeenCalled();
    });

    it('keeps the event when the admin changes their mind', async () => {
      await openDeleteDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Keep event' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(eventsApi.remove).not.toHaveBeenCalled();
      expect(screen.getByText('Event 1')).toBeInTheDocument();
    });

    it('deletes the event, refreshes the list and confirms it', async () => {
      eventsApi.remove.mockResolvedValue();
      await openDeleteDialogForEvent1();
      eventsApi.search.mockResolvedValueOnce(apiPage([makeEvent(2)]));

      await userEvent.click(screen.getByRole('button', { name: 'Yes, delete event' }));

      expect(eventsApi.remove).toHaveBeenCalledWith('e1');
      expect(await screen.findByText('Event deleted.')).toBeInTheDocument();
      expect(screen.queryByText('Event 1')).not.toBeInTheDocument();
      expect(screen.getByText('Event 2')).toBeInTheDocument();
    });

    it("explains a refusal, such as an event that still has bookings, inside the dialog", async () => {
      eventsApi.remove.mockRejectedValue(
        new ApiError({
          status: 409,
          code: 'EVENT_HAS_BOOKINGS',
          message: 'This event has confirmed bookings and cannot be deleted. Cancel them first.',
        })
      );
      await openDeleteDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Yes, delete event' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('cannot be deleted');
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Keep event' }));
      expect(screen.getByText('Event 1')).toBeInTheDocument();
    });
  });

  describe('adding seats', () => {
    async function openAddSeatsDialogForEvent1() {
      eventsApi.search.mockResolvedValueOnce(apiPage([makeEvent(1), makeEvent(2)]));
      renderPage();
      await screen.findByText('Event 1');
      await userEvent.click(screen.getByRole('button', { name: 'Add seats to Event 1' }));
      return screen.getByRole('dialog', { name: 'Add seats to Event 1' });
    }

    it('opens a dialog with the seats field ready to type in', async () => {
      await openAddSeatsDialogForEvent1();

      expect(screen.getByLabelText('Seats to add')).toHaveFocus();
    });

    it('adds the seats, updates that row and confirms it', async () => {
      eventsApi.addSeats.mockResolvedValue(makeEvent(1, { totalSeats: 150, availableSeats: 110 }));
      await openAddSeatsDialogForEvent1();

      await userEvent.type(screen.getByLabelText('Seats to add'), '50');
      await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

      expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 50);
      expect(await screen.findByText('Added 50 seats to Event 1.')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(within(rowFor('Event 1')).getByText('110 of 150 left')).toBeInTheDocument();
      expect(within(rowFor('Event 2')).getByText('60 of 100 left')).toBeInTheDocument();
    });

    it.each([
      ['nothing', ''],
      ['zero', '0'],
      ['a negative number', '-5'],
      ['a fraction', '2.5'],
    ])('does not accept %s', async (_description, text) => {
      await openAddSeatsDialogForEvent1();

      if (text) await userEvent.type(screen.getByLabelText('Seats to add'), text);
      await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

      expect(screen.getByRole('alert')).toHaveTextContent('Enter a whole number of seats, at least 1');
      expect(eventsApi.addSeats).not.toHaveBeenCalled();
    });

    it('shows a problem from the server inside the dialog', async () => {
      eventsApi.addSeats.mockRejectedValue(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }));
      await openAddSeatsDialogForEvent1();

      await userEvent.type(screen.getByLabelText('Seats to add'), '10');
      await userEvent.click(screen.getByRole('button', { name: 'Add seats' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('can be cancelled without changing anything', async () => {
      await openAddSeatsDialogForEvent1();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(eventsApi.addSeats).not.toHaveBeenCalled();
    });
  });
});