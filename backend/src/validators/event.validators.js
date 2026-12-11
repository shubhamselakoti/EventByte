/**
 * Zod schemas for event requests.
 */
const { z } = require('zod');

/** The event categories this system supports. */
const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

/** A required, trimmed, non-blank string with a friendly message. */
function requiredText(label) {
  return z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`);
}

/** Rules for every field an admin can set on an event. */
const eventFields = {
  eventCode: requiredText('Event code').toUpperCase(),
  name: requiredText('Name'),
  venue: requiredText('Venue'),
  category: z.enum(EVENT_CATEGORIES, {
    error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  }),
  // Accepts an ISO 8601 date-time string such as "2027-03-14T19:30:00.000Z"
  date: z.coerce
    .date({ error: 'Date must be a valid date and time' })
    .refine((date) => date > new Date(), 'Event date must be in the future'),
  ticketPrice: z
    .number({ error: 'Ticket price is required and must be a number' })
    .min(0, 'Ticket price cannot be negative'),
  totalSeats: z
    .number({ error: 'Total seats is required and must be a number' })
    .int('Total seats must be a whole number')
    .min(1, 'Total seats must be at least 1'),
};

const createEventSchema = z.object(eventFields);

/**
 * Updates may change any subset of fields except seat counts, which change only
 * through add-seats (admins) and bookings. Unknown fields are rejected, not ignored,
 * so an admin is never misled into thinking seats were changed.
 */
const { totalSeats, ...updatableFields } = eventFields;
const updateEventSchema = z
  .strictObject(updatableFields, {
    error: 'This field cannot be changed here (use add-seats to add seats)',
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'Provide at least one field to update',
  });

/** An optional, non-negative price from a query string (query values arrive as text). */
function optionalPrice(label) {
  return z.coerce
    .number({ error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .optional();
}

/** An optional date from a query string. */
function optionalDate(label) {
  return z.coerce.date({ error: `${label} must be a valid date` }).optional();
}

const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z
      .enum(EVENT_CATEGORIES, { error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` })
      .optional(),
    dateFrom: optionalDate('dateFrom'),
    dateTo: optionalDate('dateTo'),
    minPrice: optionalPrice('minPrice'),
    maxPrice: optionalPrice('maxPrice'),
    // Admins only: also list events that have already happened. Query values arrive as text.
    includePast: z
      .enum(['true', 'false'], { error: 'includePast must be true or false' })
      .transform((value) => value === 'true')
      .optional(),
    page: z.coerce.number().int().min(1, 'page must be at least 1').default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1, 'limit must be at least 1')
      .max(100, 'limit cannot be more than 100')
      .default(10),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot be greater than maxPrice', path: ['minPrice'] }
  )
    .refine((q) => !q.dateFrom || !q.dateTo || q.dateTo >= q.dateFrom, {
    message: 'dateFrom cannot be after dateTo',
    path: ['dateFrom'],
  });

const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats is required and must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1'),
});

module.exports = {
  EVENT_CATEGORIES,
  createEventSchema,
  updateEventSchema,
  searchEventsQuerySchema,
  addSeatsSchema,
};