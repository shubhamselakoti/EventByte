import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from './context/authContext';
import App from './App';

// The pages load their data on arrival; give them canned answers instead of real requests
vi.mock('./services/eventsApi', () => ({
  eventsApi: {
    search: vi.fn().mockResolvedValue({
      events: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    }),
    get: vi.fn().mockResolvedValue({
      id: 'e1',
      eventCode: 'ROCK-2027',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      date: '2099-03-14T14:00:00.000Z',
      ticketPrice: 1500,
      totalSeats: 100,
      availableSeats: 50,
    }),
    book: vi.fn(),
  },
}));
vi.mock('./services/bookingsApi', () => ({
  bookingsApi: { listMine: vi.fn().mockResolvedValue([]), cancel: vi.fn() },
}));

const asha = { id: '1', name: 'Asha Verma', role: 'user' };
const admin = { id: '2', name: 'Site Admin', role: 'admin' };

/** Render the whole app at a URL as a given visitor. */
function renderApp(path, user = null) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false, login: () => {}, logout: () => {} }}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('App routing', () => {
  it('shows the public home page to a logged-out visitor, without forcing them to log in', () => {
    renderApp('/');

    expect(screen.getByRole('heading', { level: 1, name: /pick the night/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Log in' })).not.toBeInTheDocument();
  });

  it('shows the home page to a logged-in visitor too, with a way into the events', () => {
    renderApp('/', asha);

    expect(screen.getByRole('heading', { level: 1, name: /pick the night/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Browse events' })[0]).toHaveAttribute('href', '/events');
  });

  it('keeps the events page for logged-in users and sends visitors to log in first', () => {
    renderApp('/events');

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('shows the events page to a logged-in user', () => {
    renderApp('/events', asha);

    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
  });

  it('shows the registration page', () => {
    renderApp('/register');

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
  });

  it('shows a friendly page for an unknown address, with a way back', () => {
    renderApp('/no/such/page', asha);

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/events');
  });

  it('shows the navigation bar on every page', () => {
    renderApp('/login');

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('shows a footer on every page', () => {
    renderApp('/login');

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

    it('shows event details to a logged-in user', async () => {
    renderApp('/events/e1', asha);

    expect(await screen.findByRole('heading', { level: 1, name: 'Rock Night' })).toBeInTheDocument();
  });

  it('asks a visitor to log in before showing event details', () => {
    renderApp('/events/e1');

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('shows My bookings to a logged-in user and asks visitors to log in first', async () => {
    renderApp('/my-bookings', asha);
    expect(await screen.findByRole('heading', { level: 1, name: 'My bookings' })).toBeInTheDocument();
  });

  it('asks a visitor to log in before showing their bookings', () => {
    renderApp('/my-bookings');

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('sends someone who reaches the booking confirmation without a booking to their bookings', async () => {
    renderApp('/booking-confirmed', asha);

    expect(await screen.findByRole('heading', { level: 1, name: 'My bookings' })).toBeInTheDocument();
  });

    describe('admin area', () => {
    it('shows the dashboard to an admin', async () => {
      renderApp('/admin', admin);

      expect(await screen.findByRole('heading', { level: 1, name: 'Manage events' })).toBeInTheDocument();
    });

    it('shows the create and edit forms to an admin', async () => {
      renderApp('/admin/events/new', admin);
      expect(await screen.findByRole('heading', { level: 1, name: 'Create event' })).toBeInTheDocument();
    });

    it('shows the edit form for an existing event to an admin', async () => {
      renderApp('/admin/events/e1/edit', admin);

      expect(await screen.findByRole('heading', { level: 1, name: 'Edit event' })).toBeInTheDocument();
    });

    it.each(['/admin', '/admin/events/new', '/admin/events/e1/edit'])(
      'keeps a normal user out of %s, sending them to the events page',
      async (path) => {
        renderApp(path, asha);

        expect(await screen.findByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Manage events' })).not.toBeInTheDocument();
      }
    );

    it('asks a visitor to log in before the admin area', () => {
      renderApp('/admin');

      expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    });
  });
});