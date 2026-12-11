/**
 * A labelled dropdown, styled to match FormField.
 *
 *   <SelectField label="Category" value={value} onChange={...}>
 *     <option value="">All categories</option>
 *   </SelectField>
 */
import { useId } from 'react';

export function SelectField({ label, children, ...selectProps }) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        id={id}
        className="block h-12 w-full rounded-xl border-2 border-mist bg-white px-4 text-ink outline-none transition focus:border-cobalt focus:ring-4 focus:ring-cobalt/20"
        {...selectProps}
      >
        {children}
      </select>
    </div>
  );
}