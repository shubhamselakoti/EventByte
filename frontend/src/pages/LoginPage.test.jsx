import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { LoginPage } from './LoginPage';
import { ApiError } from '../utils/ApiError';

/** Render the login page inside a tiny app, as a visitor who may have been redirected here. */
function renderLogin({ login = vi.fn(), user = null, from } = {}) {
  const entry = from ? { pathname: '/login', state: { from } } : '/login';
  render(
    <AuthContext.Provider value={{ user, isLoading: false, login }}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<p>Register page</p>} />
          <Route path="/events" element={<p>Events page</p>} />
          <Route path="/my-bookings" element={<p>My bookings page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
  return { login };
}

/** Fill in and submit the form. */
async function logIn(email = 'asha@example.com', password = 'Secret123!') {
  await userEvent.type(screen.getByLabelText('Email'), email);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LoginPage', () => {
  it('shows the login form with a link to create an account', () => {
    renderLogin();

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute('href', '/register');
  });

  it('asks for missing fields instead of sending an empty form', async () => {
    const { login } = renderLogin();

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects a malformed email without calling the API', async () => {
    const { login } = renderLogin();

    await logIn('not-an-email');

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('logs in with the trimmed email and goes to the events page', async () => {
    const { login } = renderLogin({ login: vi.fn().mockResolvedValue({}) });

    await logIn('  asha@example.com  ', 'Secret123!');

    expect(login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'Secret123!' });
    expect(await screen.findByText('Events page')).toBeInTheDocument();
  });

  it('returns the visitor to the page they were trying to reach', async () => {
    renderLogin({ login: vi.fn().mockResolvedValue({}), from: '/my-bookings' });

    await logIn();

    expect(await screen.findByText('My bookings page')).toBeInTheDocument();
  });

  it('shows the error from the API and lets the user try again', async () => {
    const failure = new ApiError({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
    renderLogin({ login: vi.fn().mockRejectedValue(failure) });

    await logIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('disables the button while the request is in progress', async () => {
    renderLogin({ login: vi.fn(() => new Promise(() => {})) }); // never finishes

    await logIn();

    expect(await screen.findByRole('button', { name: 'Logging in…' })).toBeDisabled();
  });

  it('sends an already logged-in visitor straight to the events page', async () => {
    renderLogin({ user: { id: '1', name: 'Asha', role: 'user' } });

    await waitFor(() => expect(screen.getByText('Events page')).toBeInTheDocument());
  });
});