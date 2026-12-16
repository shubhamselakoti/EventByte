/**
 * Zod schemas for booking requests.
 */
const { z } = require('zod');
const { MAX_TICKETS_PER_USER } = require('../config/bookingRules');

const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Tickets is required and must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket')
    .max(MAX_TICKETS_PER_USER, `You can book at most ${MAX_TICKETS_PER_USER} tickets`),
});

module.exports = { bookTicketsSchema };
