import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { Footer } from './Footer';

function renderFooter(user = null) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    </AuthContext.Provider>
  );
  return within(screen.getByRole('contentinfo'));
}

describe('Footer', () => {
  it('shows the brand and the current year', () => {
    const footer = renderFooter();

    expect(footer.getByText('EventByte')).toBeInTheDocument();
    expect(footer.getByText(new RegExp(`${new Date().getFullYear()}`))).toBeInTheDocument();
  });

  it('offers log in and sign up to visitors', () => {
    const footer = renderFooter();

    expect(footer.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(footer.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
    expect(footer.queryByRole('link', { name: 'My bookings' })).not.toBeInTheDocument();
  });

  it('offers events and bookings to logged-in users', () => {
    const footer = renderFooter({ id: '1', name: 'Asha', role: 'user' });

    expect(footer.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/events');
    expect(footer.getByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/my-bookings');
    expect(footer.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
  });
});