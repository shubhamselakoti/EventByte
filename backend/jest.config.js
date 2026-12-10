/**
 * Jest configuration for the backend.
 * Tests live in /tests; coverage is measured on /src.
 */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageDirectory: 'coverage',
  // Generous timeout: mongodb-memory-server can be slow to start on first run
  testTimeout: 30000,
};