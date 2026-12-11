import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { Navbar } from './Navbar';

const normalUser = { id: '1', name: 'Asha Verma', role: 'user' };
const adminUser = { id: '2', name: 'Site Admin', role: 'admin' };

/** Render the navbar for a given visitor, with a login page to land on after logging out. */
function renderNavbar(user, logout = vi.fn()) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false, logout }}>
      <MemoryRouter initialEntries={['/events']}>
        <Navbar />
        <Routes>
          <Route path="/events" element={<p>Events page</p>} />
            <Route path="/my-bookings" element={<p>My bookings page</p>} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
  return { logout };
}

describe('Navbar', () => {
  it('offers log in and sign up, and nothing else, to a logged-out visitor', () => {
    renderNavbar(null);

    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('link', { name: 'My bookings' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument();
  });

  it('shows a normal user their events, bookings and name, but no admin link', () => {
    renderNavbar(normalUser);

    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/events');
    expect(screen.getByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/my-bookings');
    expect(screen.getByText('Asha Verma')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
  });

  it('shows an admin the admin link as well', () => {
    renderNavbar(adminUser);

    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin');
    expect(screen.getByRole('link', { name: 'My bookings' })).toBeInTheDocument();
  });

  it('logs out and returns to the login page', async () => {
    const { logout } = renderNavbar(normalUser);

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

    expect(logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('links the logo to the home page', () => {
    renderNavbar(normalUser);

    expect(screen.getByRole('link', { name: 'EventByte' })).toHaveAttribute('href', '/');
  });

  describe('menu on small screens', () => {
    it('starts closed and opens and closes with the Menu button', async () => {
      renderNavbar(normalUser);
      const menuButton = screen.getByRole('button', { name: 'Menu' });
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');

      await userEvent.click(menuButton);
      expect(menuButton).toHaveAttribute('aria-expanded', 'true');

      await userEvent.click(menuButton);
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes after a link is chosen', async () => {
      renderNavbar(normalUser);
      const menuButton = screen.getByRole('button', { name: 'Menu' });
      await userEvent.click(menuButton);

      await userEvent.click(screen.getByRole('link', { name: 'My bookings' }));

      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes when Escape is pressed', async () => {
      renderNavbar(normalUser);
      const menuButton = screen.getByRole('button', { name: 'Menu' });
      await userEvent.click(menuButton);

      await userEvent.keyboard('{Escape}');

      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    });
  });
});