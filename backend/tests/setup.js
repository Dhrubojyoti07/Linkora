const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.MONGODB_DB_NAME = 'linkora';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-key-minimum-32-characters-long';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-key-minimum-32-characters-long';
process.env.CSRF_SECRET = 'test-csrf-secret-key-minimum-32-characters-long';
process.env.ANALYTICS_IP_SALT = 'test-analytics-salt-value';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.APP_BASE_URL = 'http://localhost:5000';

const { connectDB, disconnectDB } = require('../src/config/db');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await connectDB(uri);
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
  }
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
