import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { EventFormPage } from './EventFormPage';
import { eventsApi } from '../services/eventsApi';
import { ApiError } from '../utils/ApiError';

// The network layer is replaced; these tests are about what the form does with the answers
vi.mock('../services/eventsApi', () => ({
  eventsApi: { get: vi.fn(), create: vi.fn(), update: vi.fn(), search: vi.fn() },
}));

const DAY_MS = 24 * 60 * 60 * 1000;

/** The text a datetime-local input holds for a moment `days` from now (local time, minutes only). */
function pickerValue(days) {
  const date = new Date(Date.now() + days * DAY_MS);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const savedEvent = {
  id: 'e1',
  eventCode: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  date: new Date(Date.now() + 30 * DAY_MS).toISOString(),
  ticketPrice: 1500,
  totalSeats: 100,
  availableSeats: 60,
};

/** Stands in for the dashboard: shows the message the form sends it. */
function DashboardProbe() {
  const location = useLocation();
  return <p>Dashboard: {location.state?.notice}</p>;
}

function renderPage(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/events/new" element={<EventFormPage />} />
        <Route path="/admin/events/:id/edit" element={<EventFormPage />} />
        <Route path="/admin" element={<DashboardProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

/** Fill the whole create form (any field can be overridden) without submitting. */
async function fillCreateForm(overrides = {}) {
  const v = {
    eventCode: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    date: pickerValue(30),
    ticketPrice: '1500',
    totalSeats: '100',
    ...overrides,
  };
  await userEvent.type(screen.getByLabelText('Event code'), v.eventCode);
  await userEvent.type(screen.getByLabelText('Name'), v.name);
  await userEvent.type(screen.getByLabelText('Venue'), v.venue);
  await userEvent.selectOptions(screen.getByLabelText('Category'), v.category);
  await userEvent.type(screen.getByLabelText('Date and time'), v.date);
  await userEvent.type(screen.getByLabelText('Ticket price'), v.ticketPrice);
  await userEvent.type(screen.getByLabelText('Total seats'), v.totalSeats);
}

describe('EventFormPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('creating an event', () => {
    it('shows an empty form with every field', () => {
      renderPage('/admin/events/new');

      expect(screen.getByRole('heading', { level: 1, name: 'Create event' })).toBeInTheDocument();
      ['Event code', 'Name', 'Venue', 'Category', 'Date and time', 'Ticket price', 'Total seats'].forEach((label) => {
        expect(screen.getByLabelText(label)).toBeInTheDocument();
      });
      expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/admin');
    });

    it('asks for the missing fields instead of sending an empty form', async () => {
      renderPage('/admin/events/new');

      await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

      expect(screen.getByText('Event code is required')).toBeInTheDocument();
      expect(screen.getByText('Choose a category')).toBeInTheDocument();
      expect(screen.getByText('Choose a date and time')).toBeInTheDocument();
      expect(screen.getByLabelText('Event code')).toHaveAttribute('aria-invalid', 'true');
      expect(eventsApi.create).not.toHaveBeenCalled();
    });

    it('creates the event from the form and returns to the dashboard with a message', async () => {
      eventsApi.create.mockResolvedValue({ ...savedEvent });
      renderPage('/admin/events/new');

      await fillCreateForm({ eventCode: ' rock-2027 ' });
      await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

      expect(eventsApi.create).toHaveBeenCalledWith({
        eventCode: 'rock-2027',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/),
        ticketPrice: 1500,
        totalSeats: 100,
      });
      expect(await screen.findByText('Dashboard: Event created.')).toBeInTheDocument();
    });

    it('shows progress while saving', async () => {
      eventsApi.create.mockReturnValue(new Promise(() => {})); // never finishes
      renderPage('/admin/events/new');

      await fillCreateForm();
      await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

      expect(await screen.findByRole('button', { name: 'Saving…' })).toBeDisabled();
    });

    it('shows a taken event code beside the code field', async () => {
      eventsApi.create.mockRejectedValue(
        new ApiError({ status: 409, code: 'EVENT_CODE_ALREADY_EXISTS', message: 'Event code ROCK-2027 is already in use' })
      );
      renderPage('/admin/events/new');

      await fillCreateForm();
      await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

      expect(await screen.findByText('Event code ROCK-2027 is already in use')).toBeInTheDocument();
      expect(screen.getByLabelText('Event code')).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByRole('button', { name: 'Create event' })).toBeEnabled();
    });

    it('places server validation messages next to their fields', async () => {
      eventsApi.create.mockRejectedValue(
        new ApiError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: [{ field: 'venue', message: 'Venue is required' }],
        })
      );
      renderPage('/admin/events/new');

      await fillCreateForm();
      await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

      expect(await screen.findByText('Venue is required')).toBeInTheDocument();
      expect(screen.getByLabelText('Venue')).toHaveAttribute('aria-invalid', 'true');
    });

    it('shows any other problem in an alert', async () => {
      eventsApi.create.mockRejectedValue(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }));
      renderPage('/admin/events/new');

      await fillCreateForm();
      await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
    });
  });

  describe('editing an event', () => {
    it('loads the event into the form and shows its seats as read-only information', async () => {
      eventsApi.get.mockResolvedValue(savedEvent);

      renderPage('/admin/events/e1/edit');

      expect(screen.getByRole('status')).toHaveTextContent('Loading event');
      expect(await screen.findByRole('heading', { level: 1, name: 'Edit event' })).toBeInTheDocument();
      expect(eventsApi.get).toHaveBeenCalledWith('e1');
      expect(screen.getByLabelText('Event code')).toHaveValue('ROCK-2027');
      expect(screen.getByLabelText('Name')).toHaveValue('Rock Night');
      expect(screen.getByLabelText('Venue')).toHaveValue('City Arena');
      expect(screen.getByLabelText('Category')).toHaveValue('concert');
      expect(screen.getByLabelText('Ticket price')).toHaveValue(1500);
      expect(screen.queryByLabelText('Total seats')).not.toBeInTheDocument();
      expect(screen.getByText('100 seats in total, 60 still available.')).toBeInTheDocument();
    });

    it('saves only what changed and returns to the dashboard with a message', async () => {
      eventsApi.get.mockResolvedValue(savedEvent);
      eventsApi.update.mockResolvedValue({ ...savedEvent, name: 'Rock Night Deluxe' });
      renderPage('/admin/events/e1/edit');
      await screen.findByRole('heading', { name: 'Edit event' });

      await userEvent.clear(screen.getByLabelText('Name'));
      await userEvent.type(screen.getByLabelText('Name'), 'Rock Night Deluxe');
      await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(eventsApi.update).toHaveBeenCalledWith('e1', { name: 'Rock Night Deluxe' });
      expect(await screen.findByText('Dashboard: Changes saved.')).toBeInTheDocument();
    });

    it('says so, without calling the API, when nothing was changed', async () => {
      eventsApi.get.mockResolvedValue(savedEvent);
      renderPage('/admin/events/e1/edit');
      await screen.findByRole('heading', { name: 'Edit event' });

      await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(screen.getByText('There are no changes to save.')).toBeInTheDocument();
      expect(eventsApi.update).not.toHaveBeenCalled();
    });

    it('checks changed values before saving', async () => {
      eventsApi.get.mockResolvedValue(savedEvent);
      renderPage('/admin/events/e1/edit');
      await screen.findByRole('heading', { name: 'Edit event' });

      await userEvent.clear(screen.getByLabelText('Venue'));
      await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(screen.getByText('Venue is required')).toBeInTheDocument();
      expect(eventsApi.update).not.toHaveBeenCalled();
    });

    it('says so when the event does not exist, with a way back', async () => {
      eventsApi.get.mockRejectedValue(new ApiError({ status: 404, code: 'EVENT_NOT_FOUND', message: 'Event not found' }));

      renderPage('/admin/events/missing/edit');

      expect(await screen.findByRole('heading', { name: 'Event not found' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute('href', '/admin');
    });

    it('shows other loading problems with a Try again button', async () => {
      eventsApi.get
        .mockRejectedValueOnce(new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server.' }))
        .mockResolvedValueOnce(savedEvent);
      renderPage('/admin/events/e1/edit');

      expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

      expect(await screen.findByRole('heading', { name: 'Edit event' })).toBeInTheDocument();
    });
  });
});