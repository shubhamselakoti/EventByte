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

/**
 * Login only checks that both fields are present. Format and length rules
 * belong to registration: re-checking them here would only reveal hints
 * about valid passwords, and a wrong value simply fails the credential check.
 */
const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).trim().toLowerCase().min(1, 'Email is required'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema };