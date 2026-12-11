import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { RegisterPage } from './RegisterPage';
import { ApiError } from '../utils/ApiError';

/** Render the registration page inside a tiny app. */
function renderRegister({ register = vi.fn(), user = null } = {}) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false, register }}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/events" element={<p>Events page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
  return { register };
}

/** Fill in the form (any field can be overridden) and submit it. */
async function fillAndSubmit(overrides = {}) {
  const values = {
    name: 'Asha Verma',
    email: 'asha@example.com',
    password: 'Secret123!',
    confirmPassword: 'Secret123!',
    ...overrides,
  };
  await userEvent.type(screen.getByLabelText('Full name'), values.name);
  await userEvent.type(screen.getByLabelText('Email'), values.email);
  await userEvent.type(screen.getByLabelText('Password'), values.password);
  await userEvent.type(screen.getByLabelText('Confirm password'), values.confirmPassword);
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  it('shows the registration form with a link to log in', () => {
    renderRegister();

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /log in/i })).toHaveAttribute('href', '/login');
  });

  it('asks for every missing field instead of sending an empty form', async () => {
    const { register } = renderRegister();

    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('rejects a short password and a mismatched confirmation', async () => {
    const { register } = renderRegister();

    await fillAndSubmit({ password: 'short', confirmPassword: 'other' });

    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it('registers (without sending the confirmation) and goes to the events page', async () => {
    const { register } = renderRegister({ register: vi.fn().mockResolvedValue({}) });

    await fillAndSubmit({ name: '  Asha Verma ', email: ' asha@example.com ' });

    expect(register).toHaveBeenCalledWith({
      name: 'Asha Verma',
      email: 'asha@example.com',
      password: 'Secret123!',
    });
    expect(await screen.findByText('Events page')).toBeInTheDocument();
  });

  it('shows a server problem such as an email already in use', async () => {
    const failure = new ApiError({
      status: 409,
      code: 'EMAIL_ALREADY_EXISTS',
      message: 'An account with this email already exists',
    });
    renderRegister({ register: vi.fn().mockRejectedValue(failure) });

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists');
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
  });

  it('places server validation messages next to the fields they are about', async () => {
    const failure = new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: [{ field: 'email', message: 'Invalid email address' }],
    });
    renderRegister({ register: vi.fn().mockRejectedValue(failure) });

    await fillAndSubmit();

    expect(await screen.findByText('Invalid email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('disables the button while the request is in progress', async () => {
    renderRegister({ register: vi.fn(() => new Promise(() => {})) });

    await fillAndSubmit();

    expect(await screen.findByRole('button', { name: 'Creating account…' })).toBeDisabled();
  });

  it('sends an already logged-in visitor straight to the events page', async () => {
    renderRegister({ user: { id: '1', name: 'Asha', role: 'user' } });

    await waitFor(() => expect(screen.getByText('Events page')).toBeInTheDocument());
  });
});