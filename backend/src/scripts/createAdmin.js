/**
 * Create an admin account from the command line:
 *
 *   npm run create-admin -- "Full Name" admin@example.com "a-strong-password"
 *
 * Admins cannot register through the API, so this is the only way to make one.
 * It connects to the database named in backend/.env.
 */
require('dotenv').config({ quiet: true });

const { loadEnv } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const authService = require('../services/auth.service');

async function main() {
  const [name, email, password] = process.argv.slice(2);
  if (!name || !email || !password) {
    console.error('Usage: npm run create-admin -- "Full Name" admin@example.com "password"');
    process.exit(1);
  }

  const config = loadEnv();
  await connectDatabase(config.mongodbUri);
  try {
    const admin = await authService.createAdmin({ name, email, password });
    console.log(`Admin created: ${admin.name} <${admin.email}>`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  const details = err.details ? `\n${err.details.map((d) => ` - ${d.field}: ${d.message}`).join('\n')}` : '';
  console.error(`${err.message}${details}`);
  process.exit(1);
});