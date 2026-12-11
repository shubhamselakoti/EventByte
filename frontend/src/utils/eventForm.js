/**
 * The create/edit event form: its starting values, checks, and the requests it produces.
 *
 * The form keeps everything as text (that is what inputs hold). The date is the value of a
 * datetime-local input, "YYYY-MM-DDTHH:mm" in the admin's own time zone. The API receives a
 * real moment in time (an ISO date), so the conversion happens here.
 */

export const EMPTY_EVENT_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  date: '',
  ticketPrice: '',
  totalSeats: '',
};

const pad = (number) => String(number).padStart(2, '0');

/** An ISO date as the text a datetime-local input expects, in the viewer's time zone. */
function toDateTimeLocal(isoDate) {
  const date = new Date(isoDate);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Turn a saved event into the form's text values (for editing). */
export function eventToFormValues(event) {
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    date: toDateTimeLocal(event.date),
    ticketPrice: String(event.ticketPrice),
    totalSeats: String(event.totalSeats),
  };
}

/** True for text that is a number of 0 or more. */
function isNonNegativeNumber(text) {
  return text.trim() !== '' && Number.isFinite(Number(text)) && Number(text) >= 0;
}

/** True for text that is a whole number of 1 or more. */
export function isPositiveWholeNumber(text) {
  return text.trim() !== '' && Number.isInteger(Number(text)) && Number(text) >= 1;
}

/**
 * Check the form. Returns { field: 'message' }; empty means valid.
 * When editing, pass the `original` values: the number of seats is not checked (it is
 * changed with Add seats), and a date that has not been changed is not re-checked, so an
 * admin can still fix a typo in an event that has since passed.
 */
export function validateEventForm(values, { now = new Date(), original } = {}) {
  const errors = {};

  if (!values.eventCode.trim()) errors.eventCode = 'Event code is required';
  if (!values.name.trim()) errors.name = 'Name is required';
  if (!values.venue.trim()) errors.venue = 'Venue is required';
  if (!values.category) errors.category = 'Choose a category';

  if (!values.date) {
    errors.date = 'Choose a date and time';
  } else if ((!original || values.date !== original.date) && new Date(values.date) <= now) {
    errors.date = 'The event must be in the future';
  }

  if (!isNonNegativeNumber(values.ticketPrice)) errors.ticketPrice = 'Enter a price of 0 or more';

  if (!original && !isPositiveWholeNumber(values.totalSeats)) {
    errors.totalSeats = 'Enter a whole number of seats, at least 1';
  }

  return errors;
}

/** The API request for creating an event from the form. */
export function toCreatePayload(values) {
  return {
    eventCode: values.eventCode.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    date: new Date(values.date).toISOString(),
    ticketPrice: Number(values.ticketPrice),
    totalSeats: Number(values.totalSeats),
  };
}

/**
 * The API request for editing: only the fields that changed. An empty object means nothing
 * changed. The number of seats is never sent, because the API only changes it through
 * Add seats and bookings.
 */
export function toUpdatePayload(values, original) {
  const changes = {};

  // The API treats codes that differ only in case or spaces as the same code
  if (values.eventCode.trim().toUpperCase() !== original.eventCode.trim().toUpperCase()) {
    changes.eventCode = values.eventCode.trim();
  }
  if (values.name.trim() !== original.name.trim()) changes.name = values.name.trim();
  if (values.venue.trim() !== original.venue.trim()) changes.venue = values.venue.trim();
  if (values.category !== original.category) changes.category = values.category;
  if (values.date !== original.date) changes.date = new Date(values.date).toISOString();
  if (Number(values.ticketPrice) !== Number(original.ticketPrice)) {
    changes.ticketPrice = Number(values.ticketPrice);
  }

  return changes;
}