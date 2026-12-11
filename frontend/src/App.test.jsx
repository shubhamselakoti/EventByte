import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from './context/authContext';
import App from './App';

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
  it('sends a logged-out visitor from the home page to the login page', () => {
    renderApp('/');

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('sends a logged-in visitor from the home page to the events page', () => {
    renderApp('/', asha);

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

    expect(screen.getByRole('navigation')).toBeInTheDocument();
  });
});