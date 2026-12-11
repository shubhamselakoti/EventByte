/**
 * Startup configuration: reads and checks the environment variables the server needs.
 * Failing at startup with a clear message beats failing later with a confusing one.
 */

const MIN_JWT_SECRET_LENGTH = 32;
const DEFAULT_PORT = 5000;
const MAX_PORT = 65535;

/**
 * Validate `source` (normally process.env) and return the server configuration.
 * Throws one Error listing every problem found.
 */
function loadEnv(source = process.env) {
  const problems = [];

  if (!source.MONGODB_URI) {
    problems.push('MONGODB_URI is required (your MongoDB connection string)');
  }

  if (!source.JWT_SECRET) {
    problems.push('JWT_SECRET is required (a long random string used to sign login tokens)');
  } else if (source.JWT_SECRET.length < MIN_JWT_SECRET_LENGTH) {
    problems.push(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long`);
  }

  const port = source.PORT === undefined ? DEFAULT_PORT : Number(source.PORT);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    problems.push(`PORT must be a whole number from 1 to ${MAX_PORT}, got "${source.PORT}"`);
  }

  if (problems.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${problems.join('\n - ')}`);
  }

  return {
    port,
    mongodbUri: source.MONGODB_URI,
    jwtSecret: source.JWT_SECRET,
    jwtExpiresIn: source.JWT_EXPIRES_IN || '1d',
    clientUrl: source.CLIENT_URL || 'http://localhost:5173',
  };
}

module.exports = { loadEnv };