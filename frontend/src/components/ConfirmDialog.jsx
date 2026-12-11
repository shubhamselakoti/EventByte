/**
 * A modal "Are you sure?" box for actions that cannot be undone, such as cancelling a booking.
 *
 * Built to be safe to use by keyboard and with a screen reader:
 * - the safe choice (the cancel button) is focused first, so Enter does not confirm by accident;
 *   a field marked `data-autofocus` in the content takes that first focus instead
 * - the content sits in a form, so pressing Enter in a field confirms
 * - Tab stays inside the dialog, Escape and a click on the backdrop close it
 * - focus returns to whatever opened the dialog when it closes
 * - while `busy`, every way out is blocked so the action cannot be interrupted half way
 */
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Everything inside the dialog that can take keyboard focus. */
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';
/** Confirm button colours: red for things that cannot be undone, blue for ordinary actions. */
const CONFIRM_TONES = {
  danger: 'bg-alert hover:brightness-90',
  primary: 'bg-cobalt hover:bg-cobalt-deep',
};

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busy = false,
  tone = 'danger',
  busyLabel = 'Working…',
  error,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);

  // Remember what had focus, move focus into the dialog, and give it back on close
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const firstFocus = dialogRef.current?.querySelector('[data-autofocus]') ?? cancelButtonRef.current;
    firstFocus?.focus();
    document.body.style.overflow = 'hidden'; // stop the page behind from scrolling

    return () => {
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open]);

  // Escape closes the dialog (unless an action is running)
  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open, busy, onCancel]);

  if (!open) return null;

  // Keep Tab and Shift+Tab cycling between the dialog's own controls
  const trapFocus = (event) => {
    if (event.key !== 'Tab') return;
    const controls = [...dialogRef.current.querySelectorAll(FOCUSABLE)];
    if (controls.length === 0) {
      event.preventDefault();
      return;
    }
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        data-testid="dialog-backdrop"
        className="absolute inset-0 bg-ink/60"
        onClick={() => {
          if (!busy) onCancel();
        }}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={trapFocus}
        className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_60px_-20px_rgb(20_20_43/0.6)]"
      >
        <form
            noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm();
          }}
        >
          <h2 id={titleId} className="text-2xl font-extrabold">
            {title}
          </h2>
          <div id={descriptionId} className="mt-3 text-ink-soft">
            {children}
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border-2 border-alert/30 bg-alert/5 px-4 py-3 text-sm font-medium text-alert">
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              ref={cancelButtonRef}
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="rounded-xl border-2 border-ink/80 px-5 py-2.5 font-semibold text-ink transition hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="submit"
              disabled={busy}
                className={`rounded-xl px-5 py-2.5 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${CONFIRM_TONES[tone]}`}
            >
              {busy ? busyLabel : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}