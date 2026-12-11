import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from './AuthProvider';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/authApi';
import { setUnauthorizedHandler } from '../services/api';
import { tokenStorage } from '../services/tokenStorage';
import { ApiError } from '../utils/ApiError';

// The network layer is replaced; these tests are about session behaviour
vi.mock('../services/authApi', () => ({
  authApi: { register: vi.fn(), login: vi.fn(), me: vi.fn() },
}));
vi.mock('../services/api', () => ({ api: {}, setUnauthorizedHandler: vi.fn() }));

const asha = { id: '1', name: 'Asha Verma', email: 'asha@example.com', role: 'user' };
const credentials = { email: 'asha@example.com', password: 'Secret123!' };

/** A tiny page that shows the auth state and exposes the actions as buttons. */
function Probe({ onResult = () => {} }) {
  const { user, isLoading, login, register, logout } = useAuth();
  const attempt = (action) => async () => {
    try {
      onResult({ ok: true, value: await action() });
    } catch (error) {
      onResult({ ok: false, error });
    }
  };
  return (
    <div>
      <p data-testid="state">
        {isLoading ? 'loading' : user ? `logged in as ${user.name}` : 'logged out'}
      </p>
      <button onClick={attempt(() => login(credentials))}>login</button>
      <button onClick={attempt(() => register({ name: asha.name, ...credentials }))}>register</button>
      <button onClick={attempt(() => logout())}>logout</button>
    </div>
  );
}

function renderProvider(props) {
  return render(
    <AuthProvider>
      <Probe {...props} />
    </AuthProvider>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('is logged out straight away when there is no stored token, without asking the server', () => {
    renderProvider();

    expect(screen.getByTestId('state')).toHaveTextContent('logged out');
    expect(authApi.me).not.toHaveBeenCalled();
  });

  it('restores the session from a stored token', async () => {
    tokenStorage.set('stored-token');
    authApi.me.mockResolvedValue(asha);

    renderProvider();

    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    await waitFor(() =>
      expect(screen.getByTestId('state')).toHaveTextContent('logged in as Asha Verma')
    );
  });

  it('discards a stored token the server no longer accepts', async () => {
    tokenStorage.set('stale-token');
    authApi.me.mockRejectedValue(new ApiError({ status: 401, code: 'INVALID_TOKEN', message: 'Expired' }));

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('logged out'));
    expect(tokenStorage.get()).toBeNull();
  });

  it('logs in: stores the token and exposes the user', async () => {
    authApi.login.mockResolvedValue({ token: 'new-token', user: asha });
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('logged out'));

    await userEvent.click(screen.getByText('login'));

    await waitFor(() =>
      expect(screen.getByTestId('state')).toHaveTextContent('logged in as Asha Verma')
    );
    expect(authApi.login).toHaveBeenCalledWith(credentials);
    expect(tokenStorage.get()).toBe('new-token');
  });

  it('stays logged out and passes the error on when login fails', async () => {
    const failure = new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
    authApi.login.mockRejectedValue(failure);
    const onResult = vi.fn();
    renderProvider({ onResult });
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('logged out'));

    await userEvent.click(screen.getByText('login'));

    await waitFor(() => expect(onResult).toHaveBeenCalledWith({ ok: false, error: failure }));
    expect(screen.getByTestId('state')).toHaveTextContent('logged out');
    expect(tokenStorage.get()).toBeNull();
  });

  it('registers and then logs the new user straight in', async () => {
    authApi.register.mockResolvedValue(asha);
    authApi.login.mockResolvedValue({ token: 'new-token', user: asha });
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('logged out'));

    await userEvent.click(screen.getByText('register'));

    await waitFor(() =>
      expect(screen.getByTestId('state')).toHaveTextContent('logged in as Asha Verma')
    );
    expect(authApi.register).toHaveBeenCalledWith({ name: 'Asha Verma', ...credentials });
    expect(authApi.login).toHaveBeenCalledWith(credentials);
  });

  it('logs out: forgets the token and the user', async () => {
    tokenStorage.set('stored-token');
    authApi.me.mockResolvedValue(asha);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('logged in'));

    await userEvent.click(screen.getByText('logout'));

    expect(screen.getByTestId('state')).toHaveTextContent('logged out');
    expect(tokenStorage.get()).toBeNull();
  });

  it('logs the user out when the API reports the session has expired', async () => {
    tokenStorage.set('stored-token');
    authApi.me.mockResolvedValue(asha);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('logged in'));
    const onSessionExpired = setUnauthorizedHandler.mock.calls.at(-1)[0];

    act(() => onSessionExpired());

    expect(screen.getByTestId('state')).toHaveTextContent('logged out');
    expect(tokenStorage.get()).toBeNull();
  });
});