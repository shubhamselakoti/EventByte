/**
 * Event search filters. The address bar is the source of truth, so a filtered search can
 * be bookmarked, shared and reached from a link such as /events?category=concert.
 */

/** How many events are shown per page. */
export const PAGE_SIZE = 9;

const FILTER_KEYS = ['name', 'venue', 'category', 'dateFrom', 'dateTo', 'minPrice', 'maxPrice'];

/** Read the filters from the address as form values (empty string when not set). */
export function readFilters(searchParams) {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
}

/** True if any filter (not just the page) is set in the address. */
export function hasActiveFilters(searchParams) {
  return FILTER_KEYS.some((key) => searchParams.get(key));
}

/** Build the address parameters from form values: blanks are dropped and text is trimmed. */
export function toSearchParams(values, page = 1) {
  const params = new URLSearchParams();
  FILTER_KEYS.forEach((key) => {
    const value = values[key].trim();
    if (value) params.set(key, value);
  });
  if (page > 1) params.set('page', String(page));
  return params;
}

/** A positive whole page number from the address, or 1. */
function readPage(searchParams) {
  const page = Number(searchParams.get('page'));
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/** Turn a picked date (YYYY-MM-DD) into a moment: the start or the very end of that day. */
function dayBoundary(dateText, boundary) {
  const time = boundary === 'start' ? 'T00:00:00.000' : 'T23:59:59.999';
  return new Date(`${dateText}${time}`).toISOString();
}

/** Build the parameters for the search API from the address. */
export function toApiParams(searchParams) {
  const params = { page: readPage(searchParams), limit: PAGE_SIZE };

  ['name', 'venue', 'category', 'minPrice', 'maxPrice'].forEach((key) => {
    const value = searchParams.get(key);
    if (value) params[key] = value;
  });
  if (searchParams.get('dateFrom')) params.dateFrom = dayBoundary(searchParams.get('dateFrom'), 'start');
  if (searchParams.get('dateTo')) params.dateTo = dayBoundary(searchParams.get('dateTo'), 'end');

  return params;
}

/** Whether a price field holds a number of 0 or more (empty is fine: the filter is optional). */
function isValidPrice(text) {
  return text.trim() === '' || (Number.isFinite(Number(text)) && Number(text) >= 0);
}

/** Check the form values before searching. Returns { field: 'message' }; empty means valid. */
export function validateEventFilters(values) {
  const errors = {};

  if (!isValidPrice(values.minPrice)) errors.minPrice = 'Enter a price of 0 or more';
  if (!isValidPrice(values.maxPrice)) errors.maxPrice = 'Enter a price of 0 or more';

  if (!errors.minPrice && !errors.maxPrice && values.minPrice.trim() && values.maxPrice.trim()) {
    if (Number(values.minPrice) > Number(values.maxPrice)) {
      errors.minPrice = 'Minimum price cannot be higher than the maximum';
    }
  }

  if (values.dateFrom && values.dateTo && values.dateFrom > values.dateTo) {
    errors.dateFrom = 'The start date must be on or before the end date';
  }

  return errors;
}