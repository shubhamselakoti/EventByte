import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { EventsPage } from './EventsPage';
import { eventsApi } from '../services/eventsApi';
import { ApiError } from '../utils/ApiError';

// The network layer is replaced; these tests are about what the page does with the results
vi.mock('../services/eventsApi', () => ({ eventsApi: { search: vi.fn(), get: vi.fn() } }));

const DAY_MS = 24 * 60 * 60 * 1000;

/** An event that starts `n` days from now, so tests never go stale. */
function makeEvent(n, overrides = {}) {
  return {
    id: `e${n}`,
    eventCode: `EVT-${n}`,
    name: `Event ${n}`,
    venue: `Venue ${n}`,
    category: 'concert',
    date: new Date(Date.now() + (n + 5) * DAY_MS).toISOString(),
    ticketPrice: 1000,
    totalSeats: 100,
    availableSeats: 50,
    ...overrides,
  };
}

/** What the search API answers: one page of events plus paging info. */
function apiPage(events, { page = 1, total = events.length, limit = 9 } = {}) {
  return {
    events,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/** Shows the current address so tests can check that filters and pages are kept in it. */
function LocationProbe() {
  const location = useLocation();
  return <p data-testid="address">{location.search}</p>;
}

function renderPage(url = '/events') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/events"
          element={
            <>
              <EventsPage />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows a loading state, then the events as tickets', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1), makeEvent(2)]));

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading events');
    expect(await screen.findByRole('heading', { name: 'Event 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Event 2' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('asks for the first page, without filters, to begin with', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));

    renderPage();
    await screen.findByRole('heading', { name: 'Event 1' });

    expect(eventsApi.search).toHaveBeenCalledWith({ page: 1, limit: 9 });
  });

  it('says how many events there are', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)], { total: 12 }));
    renderPage();
    expect(await screen.findByText('12 events')).toBeInTheDocument();
  });

  it('uses the singular for a single event', async () => {
    eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
    renderPage();
    expect(await screen.findByText('1 event')).toBeInTheDocument();
  });

  describe('filters', () => {
    it('start from what is in the address, such as a category link from the home page', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));

      renderPage('/events?category=concert&name=rock');
      await screen.findByRole('heading', { name: 'Event 1' });

      expect(screen.getByLabelText('Event name')).toHaveValue('rock');
      expect(screen.getByLabelText('Category')).toHaveValue('concert');
      expect(eventsApi.search).toHaveBeenCalledWith({ name: 'rock', category: 'concert', page: 1, limit: 9 });
    });

    it('search with what was typed, trimmed, and keep it in the address', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
      renderPage();
      await screen.findByRole('heading', { name: 'Event 1' });

      await userEvent.type(screen.getByLabelText('Event name'), '  jazz  ');
      await userEvent.selectOptions(screen.getByLabelText('Category'), 'sports');
      await userEvent.click(screen.getByRole('button', { name: 'Search' }));

      expect(eventsApi.search).toHaveBeenLastCalledWith({ name: 'jazz', category: 'sports', page: 1, limit: 9 });
      expect(screen.getByTestId('address')).toHaveTextContent('?name=jazz&category=sports');
    });

    it('keep the extra filters out of the way until asked for', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
      renderPage();
      await screen.findByRole('heading', { name: 'Event 1' });
      const toggle = screen.getByRole('button', { name: 'More filters' });

      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByLabelText('Venue')).not.toBeInTheDocument();

      await userEvent.click(toggle);

      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByLabelText('Venue')).toBeInTheDocument();
      expect(screen.getByLabelText('From')).toBeInTheDocument();
      expect(screen.getByLabelText('To')).toBeInTheDocument();
      expect(screen.getByLabelText('Min price')).toBeInTheDocument();
      expect(screen.getByLabelText('Max price')).toBeInTheDocument();
    });

    it('show the extra filters straight away when one is already set', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));

      renderPage('/events?venue=arena&maxPrice=900');
      await screen.findByRole('heading', { name: 'Event 1' });

      expect(screen.getByLabelText('Venue')).toHaveValue('arena');
      expect(screen.getByLabelText('Max price')).toHaveValue(900);
      expect(eventsApi.search).toHaveBeenCalledWith({ venue: 'arena', maxPrice: '900', page: 1, limit: 9 });
    });

    it('explain a conflict and do not search when the prices are the wrong way round', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
      renderPage();
      await screen.findByRole('heading', { name: 'Event 1' });
      await userEvent.click(screen.getByRole('button', { name: 'More filters' }));

      await userEvent.type(screen.getByLabelText('Min price'), '900');
      await userEvent.type(screen.getByLabelText('Max price'), '100');
      await userEvent.click(screen.getByRole('button', { name: 'Search' }));

      expect(screen.getByText('Minimum price cannot be higher than the maximum')).toBeInTheDocument();
      expect(screen.getByLabelText('Min price')).toHaveAttribute('aria-invalid', 'true');
      expect(eventsApi.search).toHaveBeenCalledTimes(1); // only the initial load
    });

    it('can be cleared in one click', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
      renderPage('/events?category=sports&name=cup');
      await screen.findByRole('heading', { name: 'Event 1' });

      await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));

      expect(screen.getByTestId('address')).toHaveTextContent('');
      expect(screen.getByLabelText('Event name')).toHaveValue('');
      expect(eventsApi.search).toHaveBeenLastCalledWith({ page: 1, limit: 9 });
      expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    });
  });

  describe('when there is nothing to show', () => {
    it('explains that no events are on yet, when no filters are set', async () => {
      eventsApi.search.mockResolvedValue(apiPage([]));

      renderPage();

      expect(await screen.findByRole('heading', { name: 'No upcoming events yet' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    });

    it('explains that nothing matches the filters, and offers to clear them', async () => {
      eventsApi.search.mockResolvedValueOnce(apiPage([])).mockResolvedValueOnce(apiPage([makeEvent(1)]));
      renderPage('/events?name=zzz');

      expect(await screen.findByRole('heading', { name: 'No events match your search' })).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

      expect(await screen.findByRole('heading', { name: 'Event 1' })).toBeInTheDocument();
      expect(eventsApi.search).toHaveBeenLastCalledWith({ page: 1, limit: 9 });
    });
  });

  describe('when loading fails', () => {
    it('shows what went wrong and lets the user try again', async () => {
      eventsApi.search
        .mockRejectedValueOnce(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }))
        .mockResolvedValueOnce(apiPage([makeEvent(1)]));

      renderPage();

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');

      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

      expect(await screen.findByRole('heading', { name: 'Event 1' })).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('pagination', () => {
    it('shows the current page and moves between pages, keeping the page in the address', async () => {
      eventsApi.search
        .mockResolvedValueOnce(apiPage([makeEvent(1)], { page: 1, total: 20 }))
        .mockResolvedValueOnce(apiPage([makeEvent(10)], { page: 2, total: 20 }));
      renderPage();
      await screen.findByRole('heading', { name: 'Event 1' });
      const pagination = screen.getByRole('navigation', { name: 'Pagination' });

      expect(within(pagination).getByText('Page 1 of 3')).toBeInTheDocument();
      expect(within(pagination).getByRole('button', { name: 'Previous page' })).toBeDisabled();

      await userEvent.click(within(pagination).getByRole('button', { name: 'Next page' }));

      expect(await screen.findByRole('heading', { name: 'Event 10' })).toBeInTheDocument();
      expect(eventsApi.search).toHaveBeenLastCalledWith({ page: 2, limit: 9 });
      expect(screen.getByTestId('address')).toHaveTextContent('?page=2');
      expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    });

    it('starts on the page named in the address', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(10)], { page: 2, total: 20 }));

      renderPage('/events?page=2');
      await screen.findByRole('heading', { name: 'Event 10' });

      expect(eventsApi.search).toHaveBeenCalledWith({ page: 2, limit: 9 });
    });

    it('is not shown when everything fits on one page', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(1)]));
      renderPage();
      await screen.findByRole('heading', { name: 'Event 1' });

      expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    });

    it('disables Next on the last page', async () => {
      eventsApi.search.mockResolvedValue(apiPage([makeEvent(19)], { page: 3, total: 20 }));
      renderPage('/events?page=3');
      await screen.findByRole('heading', { name: 'Event 19' });

      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled();
    });
  });
});