import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from './context/authContext';
import App from './App';

// The events page loads events on arrival; give it an empty answer instead of a real request
vi.mock('./services/eventsApi', () => ({
  eventsApi: {
    search: vi.fn().mockResolvedValue({
      events: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    }),
    get: vi.fn(),
  },
}));

const asha = { id: '1', name: 'Asha Verma', role: 'user' };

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
});