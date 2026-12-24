const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDB(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = uriOverride || env.mongodbUri;

  if (!uri) {
    if (env.nodeEnv === 'production') {
      throw new Error('MONGODB_URI is required in production. Refusing to start with in-memory DB.');
    }
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    if (env.nodeEnv !== 'test') {
      console.warn(
        '[WARNING] MONGODB_URI not set. Using in-memory MongoDB; all data will be lost on restart.'
      );
    }
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
