import { describe, it, expect } from 'vitest';
import {
  EMPTY_EVENT_FORM,
  eventToFormValues,
  validateEventForm,
  toCreatePayload,
  toUpdatePayload,
} from './eventForm';

const NOW = new Date('2027-01-01T12:00:00.000Z');

const filled = {
  eventCode: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  date: '2027-03-14T19:30', // what a datetime-local input holds (local time; tests run in UTC)
  ticketPrice: '1500',
  totalSeats: '100',
};

const savedEvent = {
  id: 'e1',
  eventCode: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  date: '2027-03-14T19:30:00.000Z',
  ticketPrice: 1500,
  totalSeats: 100,
  availableSeats: 60,
};

describe('eventToFormValues', () => {
  it('turns a saved event into form text, with the date in the picker format', () => {
    expect(eventToFormValues(savedEvent)).toEqual(filled);
  });

  it('starts the create form empty', () => {
    expect(Object.values(EMPTY_EVENT_FORM).every((value) => value === '')).toBe(true);
  });
});

describe('validateEventForm', () => {
  it('accepts a complete, sensible form', () => {
    expect(validateEventForm(filled, { now: NOW })).toEqual({});
  });

  it('asks for every missing field', () => {
    expect(validateEventForm(EMPTY_EVENT_FORM, { now: NOW })).toEqual({
      eventCode: 'Event code is required',
      name: 'Name is required',
      venue: 'Venue is required',
      category: 'Choose a category',
      date: 'Choose a date and time',
      ticketPrice: 'Enter a price of 0 or more',
      totalSeats: 'Enter a whole number of seats, at least 1',
    });
  });

  it('treats text of only spaces as missing', () => {
    expect(validateEventForm({ ...filled, name: '   ', venue: ' ' }, { now: NOW })).toEqual({
      name: 'Name is required',
      venue: 'Venue is required',
    });
  });

  it('accepts a free event', () => {
    expect(validateEventForm({ ...filled, ticketPrice: '0' }, { now: NOW })).toEqual({});
  });

  it.each(['-1', 'abc'])('rejects the price "%s"', (ticketPrice) => {
    expect(validateEventForm({ ...filled, ticketPrice }, { now: NOW })).toEqual({
      ticketPrice: 'Enter a price of 0 or more',
    });
  });

  it.each(['0', '-5', '2.5', 'many'])('rejects the number of seats "%s"', (totalSeats) => {
    expect(validateEventForm({ ...filled, totalSeats }, { now: NOW })).toEqual({
      totalSeats: 'Enter a whole number of seats, at least 1',
    });
  });

  it('rejects a date in the past', () => {
    expect(validateEventForm({ ...filled, date: '2026-12-31T10:00' }, { now: NOW })).toEqual({
      date: 'The event must be in the future',
    });
  });

  describe('when editing', () => {
    const edit = { now: NOW, original: filled };

    it('does not ask for the number of seats, which is changed with Add seats', () => {
      expect(validateEventForm({ ...filled, totalSeats: '' }, edit)).toEqual({});
    });

    it('lets the admin keep a date that has since passed, since it is not being changed', () => {
      const past = { ...filled, date: '2026-06-01T10:00' };

      expect(validateEventForm(past, { now: NOW, original: past })).toEqual({});
    });

    it('still requires a changed date to be in the future', () => {
      const past = { ...filled, date: '2026-06-01T10:00' };

      expect(validateEventForm({ ...past, date: '2026-07-01T10:00' }, { now: NOW, original: past })).toEqual({
        date: 'The event must be in the future',
      });
    });
  });
});

describe('toCreatePayload', () => {
  it('builds the API request: trimmed text, numbers, and the date as a moment in time', () => {
    expect(toCreatePayload({ ...filled, eventCode: ' rock-2027 ', name: ' Rock Night ' })).toEqual({
      eventCode: 'rock-2027',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      date: '2027-03-14T19:30:00.000Z',
      ticketPrice: 1500,
      totalSeats: 100,
    });
  });
});

describe('toUpdatePayload', () => {
  it('sends nothing when nothing changed', () => {
    expect(toUpdatePayload(filled, filled)).toEqual({});
  });

  it('sends only the fields that changed', () => {
    const values = { ...filled, name: 'Rock Night Deluxe', ticketPrice: '2000', date: '2027-04-01T20:00' };

    expect(toUpdatePayload(values, filled)).toEqual({
      name: 'Rock Night Deluxe',
      ticketPrice: 2000,
      date: '2027-04-01T20:00:00.000Z',
    });
  });

  it('ignores changes of letter case or spaces in the event code, which the API treats as the same code', () => {
    expect(toUpdatePayload({ ...filled, eventCode: ' rock-2027 ' }, filled)).toEqual({});
  });

  it('never sends the number of seats', () => {
    expect(toUpdatePayload({ ...filled, totalSeats: '500' }, filled)).toEqual({});
  });
    it('sends the new event code, as typed but trimmed, when it really changes', () => {
    expect(toUpdatePayload({ ...filled, eventCode: ' new-code ' }, filled)).toEqual({ eventCode: 'new-code' });
  });

  it('sends a changed venue and category', () => {
    expect(toUpdatePayload({ ...filled, venue: ' Town Hall ', category: 'theatre' }, filled)).toEqual({
      venue: 'Town Hall',
      category: 'theatre',
    });
  });
});