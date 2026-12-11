import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { HomePage } from './HomePage';

/** Render the home page for a visitor (user = null) or a logged-in user. */
function renderHome(user = null) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('HomePage', () => {
  it('leads with what the product does', () => {
    renderHome();

    expect(screen.getByRole('heading', { level: 1, name: /pick the night\. book the seats\./i })).toBeInTheDocument();
  });

  describe('for a visitor', () => {
    it('invites them to create an account or log in', () => {
      renderHome();

      expect(screen.getAllByRole('link', { name: 'Create free account' })[0]).toHaveAttribute('href', '/register');
      expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
      expect(screen.queryByRole('link', { name: 'My bookings' })).not.toBeInTheDocument();
    });

    it('repeats the invitation to sign up at the end of the page', () => {
      renderHome();

      const closing = screen.getByRole('region', { name: 'Ready for your next night out?' });
      expect(within(closing).getByRole('link', { name: 'Create free account' })).toHaveAttribute('href', '/register');
    });
  });

  describe('for a logged-in user', () => {
    const asha = { id: '1', name: 'Asha Verma', role: 'user' };

    it('greets them and sends them to events and their bookings', () => {
      renderHome(asha);

      expect(screen.getByText('Welcome back, Asha')).toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: 'Browse events' })[0]).toHaveAttribute('href', '/events');
      expect(screen.getByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/my-bookings');
      expect(screen.queryByRole('link', { name: 'Create free account' })).not.toBeInTheDocument();
    });
  });

  it('links each kind of event to the events page filtered by that category', () => {
    renderHome();

    const kinds = screen.getByRole('navigation', { name: 'Browse by kind of event' });
    expect(within(kinds).getByRole('link', { name: /concerts/i })).toHaveAttribute('href', '/events?category=concert');
    expect(within(kinds).getByRole('link', { name: /conferences/i })).toHaveAttribute('href', '/events?category=conference');
    expect(within(kinds).getByRole('link', { name: /sports/i })).toHaveAttribute('href', '/events?category=sports');
    expect(within(kinds).getByRole('link', { name: /theatre/i })).toHaveAttribute('href', '/events?category=theatre');
  });

  it('explains the three steps from finding an event to showing up, in order', () => {
    renderHome();

    const steps = within(screen.getByRole('list', { name: 'How it works' })).getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent('Find an event');
    expect(steps[1]).toHaveTextContent('Choose your tickets');
    expect(steps[2]).toHaveTextContent('Show up');
  });

  it('states what the service guarantees', () => {
    renderHome();

    expect(screen.getByRole('heading', { name: 'Seats are never oversold' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The price you see is the price you pay' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cancel until the event starts' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'All your bookings in one place' })).toBeInTheDocument();
  });
});