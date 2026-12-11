/**
 * Database connection for the running application (tests use their own throwaway database).
 */
const mongoose = require('mongoose');

/**
 * Connect to MongoDB and make sure every model's indexes (such as the unique email
 * and event code indexes) exist before any request is served.
 * Models must already be loaded; requiring the app loads them all.
 */
async function connectDatabase(uri) {
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

/** Close the connection. */
async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, disconnectDatabase };