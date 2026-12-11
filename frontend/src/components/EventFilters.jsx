/**
 * The search form above the events list: name and category up front, and the rest
 * (venue, dates, price range) behind "More filters". It checks the values before
 * handing them to onSearch, and it starts from `initialValues` (taken from the address).
 */
import { useState } from 'react';
import { FormField } from './FormField';
import { SelectField } from './SelectField';
import { CATEGORY_OPTIONS } from '../utils/categories';
import { validateEventFilters } from '../utils/eventFilters';

/** The filters that live behind "More filters". */
const EXTRA_KEYS = ['venue', 'dateFrom', 'dateTo', 'minPrice', 'maxPrice'];

export function EventFilters({ initialValues, hasActiveFilters, onSearch, onClear }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [showMore, setShowMore] = useState(() => EXTRA_KEYS.some((key) => initialValues[key]));

  const handleChange = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validateEventFilters(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setShowMore(true); // make sure the problem is visible
      return;
    }
    onSearch(values);
  };

  return (
    <form
      role="search"
      aria-label="Search events"
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl bg-white p-5 shadow-[0_1px_0_rgb(20_20_43/0.06),0_18px_40px_-28px_rgb(20_20_43/0.35)] sm:p-6"
    >
      <div className="grid gap-4 md:grid-cols-[1fr_15rem_auto] md:items-end">
        <FormField label="Event name" name="name" value={values.name} onChange={handleChange} placeholder="Try &quot;jazz&quot; or &quot;final&quot;" />
        <SelectField label="Category" name="category" value={values.category} onChange={handleChange}>
          <option value="">All categories</option>
          {CATEGORY_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        <button
          type="submit"
          className="h-12 rounded-xl bg-cobalt px-6 font-semibold text-white transition hover:bg-cobalt-deep"
        >
          Search
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="button"
          aria-expanded={showMore}
          onClick={() => setShowMore((open) => !open)}
          className="font-semibold text-cobalt underline-offset-4 hover:underline"
        >
          More filters
        </button>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {showMore && (
        <div className="mt-5 grid gap-4 border-t-2 border-dashed border-mist pt-5 sm:grid-cols-2 lg:grid-cols-5">
          <FormField label="Venue" name="venue" value={values.venue} onChange={handleChange} />
          <FormField label="From" name="dateFrom" type="date" value={values.dateFrom} onChange={handleChange} error={errors.dateFrom} />
          <FormField label="To" name="dateTo" type="date" value={values.dateTo} onChange={handleChange} />
          <FormField label="Min price" name="minPrice" type="number" min="0" inputMode="decimal" value={values.minPrice} onChange={handleChange} error={errors.minPrice} />
          <FormField label="Max price" name="maxPrice" type="number" min="0" inputMode="decimal" value={values.maxPrice} onChange={handleChange} error={errors.maxPrice} />
        </div>
      )}
    </form>
  );
}