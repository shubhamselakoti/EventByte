import { describe, it, expect } from 'vitest';
import {
  PAGE_SIZE,
  readFilters,
  toSearchParams,
  toApiParams,
  validateEventFilters,
  hasActiveFilters,
} from './eventFilters';

const empty = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

describe('readFilters', () => {
  it('reads every filter from the address, using empty strings for missing ones', () => {
    const params = new URLSearchParams('name=rock&category=concert&minPrice=500&page=3');

    expect(readFilters(params)).toEqual({ ...empty, name: 'rock', category: 'concert', minPrice: '500' });
  });

  it('gives all-empty filters for an address without any', () => {
    expect(readFilters(new URLSearchParams())).toEqual(empty);
  });
});

describe('toSearchParams', () => {
  it('keeps only filled-in filters, trimmed', () => {
    const params = toSearchParams({ ...empty, name: '  rock  ', category: 'concert', venue: '   ' });

    expect(params.toString()).toBe('name=rock&category=concert');
  });

  it('adds the page only when it is not the first', () => {
    expect(toSearchParams({ ...empty, name: 'rock' }, 1).toString()).toBe('name=rock');
    expect(toSearchParams({ ...empty, name: 'rock' }, 3).toString()).toBe('name=rock&page=3');
  });
});

describe('toApiParams', () => {
  it('asks for the first page of the standard size when the address has no filters', () => {
    expect(toApiParams(new URLSearchParams())).toEqual({ page: 1, limit: PAGE_SIZE });
  });

  it('passes text, category, prices and the page through', () => {
    const params = new URLSearchParams('name=rock&venue=arena&category=sports&minPrice=100&maxPrice=900&page=2');

    expect(toApiParams(params)).toEqual({
      name: 'rock',
      venue: 'arena',
      category: 'sports',
      minPrice: '100',
      maxPrice: '900',
      page: 2,
      limit: PAGE_SIZE,
    });
  });

  it('turns picked dates into the start and the very end of those days', () => {
    const params = new URLSearchParams('dateFrom=2027-03-10&dateTo=2027-03-20');

    const api = toApiParams(params);

    // The test environment runs in UTC (see vite.config.js)
    expect(api.dateFrom).toBe('2027-03-10T00:00:00.000Z');
    expect(api.dateTo).toBe('2027-03-20T23:59:59.999Z');
  });

  it('falls back to page 1 for a nonsense page', () => {
    expect(toApiParams(new URLSearchParams('page=abc')).page).toBe(1);
    expect(toApiParams(new URLSearchParams('page=-4')).page).toBe(1);
  });
});

describe('validateEventFilters', () => {
  it('accepts empty and sensible filters', () => {
    expect(validateEventFilters(empty)).toEqual({});
    expect(validateEventFilters({ ...empty, minPrice: '100', maxPrice: '100' })).toEqual({});
  });

  it('rejects a negative or non-numeric price', () => {
    expect(validateEventFilters({ ...empty, minPrice: '-5' })).toEqual({
      minPrice: 'Enter a price of 0 or more',
    });
    expect(validateEventFilters({ ...empty, maxPrice: 'cheap' })).toEqual({
      maxPrice: 'Enter a price of 0 or more',
    });
  });

  it('rejects a minimum price above the maximum', () => {
    expect(validateEventFilters({ ...empty, minPrice: '900', maxPrice: '100' })).toEqual({
      minPrice: 'Minimum price cannot be higher than the maximum',
    });
  });

  it('rejects a start date after the end date', () => {
    expect(validateEventFilters({ ...empty, dateFrom: '2027-03-20', dateTo: '2027-03-10' })).toEqual({
      dateFrom: 'The start date must be on or before the end date',
    });
  });
});

describe('hasActiveFilters', () => {
  it('is true when any filter is set, ignoring the page', () => {
    expect(hasActiveFilters(new URLSearchParams('category=concert'))).toBe(true);
    expect(hasActiveFilters(new URLSearchParams('page=2'))).toBe(false);
    expect(hasActiveFilters(new URLSearchParams())).toBe(false);
  });
});