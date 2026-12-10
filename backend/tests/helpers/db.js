/**
 * Test database helper.
 *
 * Starts a real, throwaway MongoDB server (mongodb-memory-server runs an actual
 * mongod binary), so integration tests exercise genuine database behaviour
 * such as unique indexes, without touching the development database.
 */
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

/** Start the throwaway server and connect Mongoose to it. */
async function connect() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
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

module.exports = { connect, clearDatabase, disconnect };