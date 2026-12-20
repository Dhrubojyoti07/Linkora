const mongoose = require('mongoose');
const { env, REQUIRED_DB_NAME } = require('./env');

const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY_MS = 2000;

/**
 * Connect Mongoose exclusively to the dedicated `linkora` database.
 * Retries transient connection errors and verifies database isolation.
 */
async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error('MongoDB connection URI is not configured.');
  }

  mongoose.set('strictQuery', true);

  let attempt = 0;
  while (attempt < MAX_RETRIES) {
    attempt += 1;
    try {
      await mongoose.connect(uri, {
        dbName: REQUIRED_DB_NAME,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      });

      const activeDbName = mongoose.connection.name;
      if (activeDbName !== REQUIRED_DB_NAME) {
        await mongoose.disconnect();
        throw new Error(
          `Database isolation check failed: connected to "${activeDbName}" instead of "${REQUIRED_DB_NAME}".`
        );
      }

      if (!env.isTest) {
        console.log(`[DB] Connected to MongoDB database "${activeDbName}"`);
      }

      return mongoose.connection;
    } catch (error) {
      const isLastAttempt = attempt >= MAX_RETRIES;
      console.error(
        `[DB] Connection attempt ${attempt}/${MAX_RETRIES} failed: ${error.message}`
      );
      if (isLastAttempt) {
        throw error;
      }
      const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/**
 * Gracefully close the MongoDB connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    if (!env.isTest) {
      console.log('[DB] MongoDB connection closed gracefully.');
    }
  }
}

/**
 * Ping the `linkora` database and return measured latency & status.
 */
async function checkDBHealth() {
  const start = Date.now();
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return {
        connected: false,
        database: mongoose.connection.name || null,
        latencyMs: null,
      };
    }

    await mongoose.connection.db.admin().ping();
    return {
      connected: true,
      database: mongoose.connection.name,
      latencyMs: Date.now() - start,
    };
  } catch {
    return {
      connected: false,
      database: mongoose.connection.name || null,
      latencyMs: Date.now() - start,
    };
  }
}

module.exports = {
  connectDB,
  disconnectDB,
  checkDBHealth,
};
