import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';

function renderDialog(props = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      open
      title="Cancel this booking?"
      confirmLabel="Yes, cancel booking"
      cancelLabel="Keep booking"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    >
      Your tickets will go back on sale.
    </ConfirmDialog>
  );
  return { onConfirm, onCancel };
}

describe('ConfirmDialog', () => {
  it('shows nothing while closed', () => {
    render(
      <ConfirmDialog open={false} title="Cancel this booking?" onConfirm={() => {}} onCancel={() => {}}>
        Details
      </ConfirmDialog>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a modal dialog named by its title, with the explanation and both choices', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Your tickets will go back on sale.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yes, cancel booking' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep booking' })).toBeInTheDocument();
  });

  it('starts with the safe choice focused, so pressing Enter by accident does not confirm', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Keep booking' })).toHaveFocus();
  });

  it('confirms and cancels through its buttons', async () => {
    const { onConfirm, onCancel } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel booking' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('closes with the Escape key and when the dark backdrop is clicked', async () => {
    const { onCancel } = renderDialog();

    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByTestId('dialog-backdrop'));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('keeps keyboard focus inside the dialog while it is open', async () => {
    renderDialog();
    const keep = screen.getByRole('button', { name: 'Keep booking' });
    const confirm = screen.getByRole('button', { name: 'Yes, cancel booking' });

    await userEvent.tab();
    expect(confirm).toHaveFocus();

    await userEvent.tab(); // would leave the dialog; wraps back to the first button
    expect(keep).toHaveFocus();

    await userEvent.tab({ shift: true }); // wraps to the last button
    expect(confirm).toHaveFocus();
  });

  it('shows progress and blocks every way out while the action is running', async () => {
    const { onCancel } = renderDialog({ busy: true, busyLabel: 'Cancelling…' });

    expect(screen.getByRole('button', { name: 'Cancelling…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep booking' })).toBeDisabled();

    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByTestId('dialog-backdrop'));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('shows what went wrong without closing', () => {
    renderDialog({ error: 'This event has already started' });

    expect(screen.getByRole('alert')).toHaveTextContent('This event has already started');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('returns focus to the button that opened it once it closes', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <ConfirmDialog open={open} title="Sure?" onConfirm={() => {}} onCancel={() => setOpen(false)}>
            Details
          </ConfirmDialog>
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });

    await userEvent.click(opener);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  
});

  describe('with a form field inside', () => {
    function renderWithField(props = {}) {
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      render(
        <ConfirmDialog
          open
          title="Add seats"
          confirmLabel="Add seats"
          cancelLabel="Cancel"
          onConfirm={onConfirm}
          onCancel={onCancel}
          {...props}
        >
          <label>
            Seats to add
            <input data-autofocus type="number" />
          </label>
        </ConfirmDialog>
      );
      return { onConfirm, onCancel };
    }

    it('focuses the field marked data-autofocus instead of the cancel button', () => {
      renderWithField();

      expect(screen.getByLabelText('Seats to add')).toHaveFocus();
    });

    it('confirms when Enter is pressed inside the field', async () => {
      const { onConfirm } = renderWithField();

      await userEvent.type(screen.getByLabelText('Seats to add'), '25{Enter}');

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('keeps keyboard focus cycling through the field and both buttons', async () => {
      renderWithField();
      const field = screen.getByLabelText('Seats to add');
      const cancel = screen.getByRole('button', { name: 'Cancel' });
      const confirm = screen.getByRole('button', { name: 'Add seats' });

      await userEvent.tab();
      expect(cancel).toHaveFocus();
      await userEvent.tab();
      expect(confirm).toHaveFocus();
      await userEvent.tab(); // would leave the dialog; wraps to the field
      expect(field).toHaveFocus();
      await userEvent.tab({ shift: true }); // wraps back to the last button
      expect(confirm).toHaveFocus();
    });
  });