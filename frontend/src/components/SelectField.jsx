/**
 * A labelled dropdown with an inline error message, styled to match FormField.
 *
 *   <SelectField label="Category" value={value} onChange={...} error={message}>
 *     <option value="">All categories</option>
 *   </SelectField>
 */
import { useId } from 'react';

export function SelectField({ label, error, children, ...selectProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? errorId : undefined}
        className={`block h-12 w-full rounded-xl border-2 bg-white px-4 text-ink outline-none transition focus:ring-4 ${
          error
            ? 'border-alert focus:border-alert focus:ring-alert/20'
            : 'border-mist focus:border-cobalt focus:ring-cobalt/20'
        }`}
        {...selectProps}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-alert">
          {error}
        </p>
      )}
    </div>
  );
}