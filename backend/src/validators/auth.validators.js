/**
 * Zod schemas for authentication requests.
 * A schema both checks the input and returns a cleaned copy (e.g. trimmed strings).
 */
const { z } = require('zod');

const registerSchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('Invalid email address')),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
});

module.exports = { registerSchema };