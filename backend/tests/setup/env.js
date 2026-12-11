/**
 * Environment variables for the test run.
 *
 * Jest loads this file before every test file (see setupFiles in jest.config.js).
 * These are throwaway values for tests only; the real app reads its secrets
 * from backend/.env, which is never committed.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-not-used-in-production';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';