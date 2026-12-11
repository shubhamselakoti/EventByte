import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EventCard } from './EventCard';

const NOW = new Date('2027-01-01T00:00:00.000Z');

const rockNight = {
  id: 'evt1',
  eventCode: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  date: '2027-03-14T14:00:00.000Z', // Sunday 14 March 2027, 2:00 pm UTC
  ticketPrice: 1500,
  totalSeats: 100,
  availableSeats: 50,
};

function renderCard(overrides = {}) {
  render(
    <MemoryRouter>
      <EventCard event={{ ...rockNight, ...overrides }} now={NOW} />
    </MemoryRouter>
  );
}

describe('EventCard', () => {
  it('shows the event name, venue, category, date and price', () => {
    renderCard();

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('Concert')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText('Mar')).toBeInTheDocument();
    expect(screen.getByText('2:00 pm')).toBeInTheDocument();
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
  });

  it('links the event name to its details page', () => {
    renderCard();

    expect(screen.getByRole('link', { name: 'Rock Night' })).toHaveAttribute('href', '/events/evt1');
  });

  it('shows how many seats are left', () => {
    renderCard();

    expect(screen.getByText('50 seats left')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '50 of 100 seats available' })).toBeInTheDocument();
  });

  it('warns when seats are running low', () => {
    renderCard({ availableSeats: 3 });

    expect(screen.getByText('Only 3 seats left')).toBeInTheDocument();
  });

  it('says so when the event is sold out', () => {
    renderCard({ availableSeats: 0 });

    expect(screen.getByText('Sold out')).toBeInTheDocument();
  });

  it('says so when the event has already started', () => {
    render(
      <MemoryRouter>
        <EventCard event={rockNight} now={new Date('2027-03-15T00:00:00.000Z')} />
      </MemoryRouter>
    );

    expect(screen.getByText('Already started')).toBeInTheDocument();
  });

  it('shows a free event as Free', () => {
    renderCard({ ticketPrice: 0 });

    expect(screen.getByText('Free')).toBeInTheDocument();
  });
});