/**
 * Zod schemas for booking requests.
 */
const { z } = require('zod');

const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Tickets is required and must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket'),
});

module.exports = { bookTicketsSchema };