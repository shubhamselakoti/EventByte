import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Ticket } from './Ticket';

describe('Ticket', () => {
  it('shows its main content and the stub beside it', () => {
    render(
      <Ticket stub={<p>Stub content</p>}>
        <h2>Main content</h2>
      </Ticket>
    );

    expect(screen.getByRole('heading', { name: 'Main content' })).toBeInTheDocument();
    expect(screen.getByText('Stub content')).toBeInTheDocument();
  });

  it('works without a stub', () => {
    render(
      <Ticket>
        <h2>Main content</h2>
      </Ticket>
    );

    expect(screen.getByRole('heading', { name: 'Main content' })).toBeInTheDocument();
  });

  it('passes extra classes and attributes to the outer element', () => {
    render(
      <Ticket className="custom-class" data-testid="ticket">
        <p>Body</p>
      </Ticket>
    );

    expect(screen.getByTestId('ticket')).toHaveClass('custom-class');
  });

  it('can be set to always stack its stub below the content, for use in card grids', () => {
    render(
      <Ticket layout="stacked" stub={<p>Stub content</p>} data-testid="ticket">
        <h2>Main content</h2>
      </Ticket>
    );

    expect(screen.getByTestId('ticket')).toHaveAttribute('data-layout', 'stacked');
    expect(screen.getByText('Stub content')).toBeInTheDocument();
  });

  it('defaults to placing the stub beside the content on wide screens', () => {
    render(
      <Ticket data-testid="ticket">
        <p>Body</p>
      </Ticket>
    );

    expect(screen.getByTestId('ticket')).toHaveAttribute('data-layout', 'responsive');
  });
});