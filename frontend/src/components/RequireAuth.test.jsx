import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { RequireAuth } from './RequireAuth';

const normalUser = { id: '1', name: 'Asha', role: 'user' };
const adminUser = { id: '2', name: 'Admin', role: 'admin' };

/** Shows where the visitor came from, so tests can check the "return after login" memory. */
function LoginPage() {
  const location = useLocation();
  return <p>Login page (came from {location.state?.from ?? 'nowhere'})</p>;
}

/** Render a small app with one open page, one logged-in page and one admin-only page. */
function renderAt(path, { user = null, isLoading = false } = {}) {
  return render(
    <AuthContext.Provider value={{ user, isLoading }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/events" element={<p>Events page</p>} />
          <Route element={<RequireAuth />}>
            <Route path="/my-bookings" element={<p>My bookings page</p>} />
          </Route>
          <Route element={<RequireAuth role="admin" />}>
            <Route path="/admin" element={<p>Admin page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('RequireAuth', () => {
  it('sends a logged-out visitor to the login page, remembering where they were going', () => {
    renderAt('/my-bookings?tab=past');

    expect(screen.getByText('Login page (came from /my-bookings?tab=past)')).toBeInTheDocument();
    expect(screen.queryByText('My bookings page')).not.toBeInTheDocument();
  });

  it('shows the page to a logged-in user', () => {
    renderAt('/my-bookings', { user: normalUser });

    expect(screen.getByText('My bookings page')).toBeInTheDocument();
  });

  it('waits, without redirecting, while the stored session is being checked', () => {
    renderAt('/my-bookings', { isLoading: true });

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText(/Login page/)).not.toBeInTheDocument();
    expect(screen.queryByText('My bookings page')).not.toBeInTheDocument();
  });

  it('lets an admin into an admin-only page', () => {
    renderAt('/admin', { user: adminUser });

    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });

  it('keeps a normal user out of an admin-only page, sending them to the events page', () => {
    renderAt('/admin', { user: normalUser });

    expect(screen.getByText('Events page')).toBeInTheDocument();
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
  });

  it('sends a logged-out visitor to log in before an admin-only page', () => {
    renderAt('/admin');

    expect(screen.getByText('Login page (came from /admin)')).toBeInTheDocument();
  });
});