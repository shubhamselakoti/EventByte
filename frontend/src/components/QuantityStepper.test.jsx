import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuantityStepper } from './QuantityStepper';

function renderStepper(props = {}) {
  const onChange = vi.fn();
  render(<QuantityStepper label="Tickets" value={2} min={1} max={5} onChange={onChange} {...props} />);
  return { onChange };
}

describe('QuantityStepper', () => {
  it('shows the label and the current number', () => {
    renderStepper();

    expect(screen.getByRole('group', { name: 'Tickets' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2');
  });

  it('asks for one more or one fewer when the buttons are pressed', async () => {
    const { onChange } = renderStepper();

    await userEvent.click(screen.getByRole('button', { name: 'Add one ticket' }));
    expect(onChange).toHaveBeenLastCalledWith(3);

    await userEvent.click(screen.getByRole('button', { name: 'Remove one ticket' }));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('cannot go below the minimum', async () => {
    const { onChange } = renderStepper({ value: 1 });

    const remove = screen.getByRole('button', { name: 'Remove one ticket' });
    expect(remove).toBeDisabled();
    await userEvent.click(remove);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('cannot go above the maximum', async () => {
    const { onChange } = renderStepper({ value: 5 });

    const add = screen.getByRole('button', { name: 'Add one ticket' });
    expect(add).toBeDisabled();
    await userEvent.click(add);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('can be switched off entirely, for example while booking is in progress', () => {
    renderStepper({ disabled: true });

    expect(screen.getByRole('button', { name: 'Add one ticket' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove one ticket' })).toBeDisabled();
  });
});