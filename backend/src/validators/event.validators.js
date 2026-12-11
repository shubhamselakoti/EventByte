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

const createEventSchema = z.object({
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
});

module.exports = { EVENT_CATEGORIES, createEventSchema };