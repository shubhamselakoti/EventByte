/**
 * A labelled text input with an inline error message.
 * The label is tied to the input (clicking the label focuses it, screen readers read it)
 * and an invalid field is marked with aria-invalid and linked to its message.
 */
import { useId } from 'react';

export function FormField({ label, error, type = 'text', ...inputProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        type={type}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? errorId : undefined}
        className={`block w-full rounded-xl border-2 bg-white px-4 py-2.5 text-ink outline-none transition placeholder:text-ink-soft/60 focus:ring-4 ${
          error
            ? 'border-alert focus:border-alert focus:ring-alert/20'
            : 'border-mist focus:border-cobalt focus:ring-cobalt/20'
        }`}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-alert">
          {error}
        </p>
      )}
    </div>
  );
}