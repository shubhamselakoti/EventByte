/**
 * Test database helper.
 *
 * Starts a real, throwaway MongoDB server (mongodb-memory-server runs an actual
 * mongod binary), so integration tests exercise genuine database behaviour
 * such as unique indexes, without touching the development database.
 */
const os = require('os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

/**
 * Connection options for tests.
 *
 * MongoDB driver 7.6+ loads Node's `os` module with a dynamic import() to build
 * its connection handshake. Jest's CommonJS sandbox silently rejects that import,
 * so the handshake is incomplete and the server refuses the connection with
 * "Missing required sub-document 'driver' in the client metadata document".
 * Passing `os` explicitly skips the dynamic import. Only tests need this;
 * the app runs in plain Node and connects normally.
 * Upstream issue: https://jira.mongodb.org/browse/NODE-7832
 */
const TEST_CONNECTION_OPTIONS = {
  runtimeAdapters: { os },
};

/** Start the throwaway server and connect Mongoose to it. */
async function connect() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri(), TEST_CONNECTION_OPTIONS);
  // Wait until every model's indexes (e.g. the unique email index) are built,
  // so tests that depend on them never race MongoDB's background index build.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

/** Remove all documents so every test starts from an empty database. */
async function clearDatabase() {
  const { collections } = mongoose.connection;
  for (const name of Object.keys(collections)) {
    await collections[name].deleteMany({});
  }
}

/** Drop the database, disconnect, and stop the server. */
async function disconnect() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

/**
 * Register the standard database lifecycle for a test file:
 * one server per file, an empty database before every test, clean shutdown at the end.
 * Call it once at the top level of any test file that touches MongoDB.
 */
function useTestDatabase() {
  beforeAll(connect);
  afterEach(clearDatabase);
  afterAll(disconnect);
}

module.exports = { connect, clearDatabase, disconnect, useTestDatabase };