/**
 * Unit tests for loadEnv, which checks the environment variables the server
 * needs at startup so a mistake in .env fails fast with a clear message.
 */
const { loadEnv } = require('../../../src/config/env');

const validEnv = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/event_ticket_booking',
  JWT_SECRET: 'a-long-random-secret-of-at-least-32-characters',
};

describe('loadEnv', () => {
  it('returns the configuration, filling in defaults for optional values', () => {
    const config = loadEnv(validEnv);

    expect(config).toEqual({
      port: 5000,
      mongodbUri: validEnv.MONGODB_URI,
      jwtSecret: validEnv.JWT_SECRET,
      jwtExpiresIn: '1d',
      clientUrl: 'http://localhost:5173',
    });
  });

  it('uses PORT, JWT_EXPIRES_IN and CLIENT_URL when they are set', () => {
    const config = loadEnv({
      ...validEnv,
      PORT: '8080',
      JWT_EXPIRES_IN: '2h',
      CLIENT_URL: 'https://tickets.example.com',
    });

    expect(config).toMatchObject({
      port: 8080,
      jwtExpiresIn: '2h',
      clientUrl: 'https://tickets.example.com',
    });
  });

  it('names every missing required variable in one error', () => {
    expect(() => loadEnv({})).toThrow(/MONGODB_URI/);
    expect(() => loadEnv({})).toThrow(/JWT_SECRET/);
  });

  it('rejects a JWT secret shorter than 32 characters', () => {
    expect(() => loadEnv({ ...validEnv, JWT_SECRET: 'too-short' })).toThrow(/at least 32 characters/);
  });

  it.each(['abc', '0', '-5', '70000', '80.5'])('rejects the invalid port %s', (port) => {
    expect(() => loadEnv({ ...validEnv, PORT: port })).toThrow(/PORT/);
  });
});