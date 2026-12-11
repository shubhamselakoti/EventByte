/**
 * Entry point: loads configuration, connects to MongoDB and starts the HTTP server.
 * Run with `npm start` (or `npm run dev` for automatic restarts while developing).
 */
require('dotenv').config({ quiet: true });

const { loadEnv } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/db');

async function main() {
  const config = loadEnv();
  const app = require('./app'); // required after dotenv so the app sees the .env values

  await connectDatabase(config.mongodbUri);
  const server = app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });

  // Close connections cleanly when the process is asked to stop (Ctrl+C or a deployment restart)
  const shutdown = () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});