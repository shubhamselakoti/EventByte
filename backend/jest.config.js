/**
 * Jest configuration for the backend.
 * Tests live in /tests; coverage is measured on /src.
 */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Sets test-only environment variables (e.g. JWT_SECRET) before each test file
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageDirectory: 'coverage',
  // Generous timeout: mongodb-memory-server can be slow to start on first run
  testTimeout: 30000,
};