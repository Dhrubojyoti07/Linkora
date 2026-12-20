const mongoose = require('mongoose');
const { validateEnv } = require('../src/config/env');
const User = require('../src/models/User');
const Link = require('../src/models/Link');
const ClickEvent = require('../src/models/ClickEvent');
const RefreshToken = require('../src/models/RefreshToken');
const Session = require('../src/models/Session');

describe('MongoDB Database Isolation & Environment Validation', () => {
  test('connects exclusively to the dedicated "linkora" database', () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).toBe('linkora');
  });

  test('uses explicit Linkora collection names', () => {
    expect(User.collection.collectionName).toBe('users');
    expect(Link.collection.collectionName).toBe('links');
    expect(ClickEvent.collection.collectionName).toBe('click_events');
    expect(RefreshToken.collection.collectionName).toBe('refresh_tokens');
    expect(Session.collection.collectionName).toBe('sessions');
  });

  test('ensures unique and TTL indexes are registered properly', async () => {
    await Promise.all([
      User.syncIndexes(),
      Link.syncIndexes(),
      RefreshToken.syncIndexes(),
      Session.syncIndexes(),
    ]);

    const userIndexes = await User.collection.indexes();
    const linkIndexes = await Link.collection.indexes();
    const rtIndexes = await RefreshToken.collection.indexes();
    const sessionIndexes = await Session.collection.indexes();

    expect(userIndexes.some((idx) => idx.key.email === 1 && idx.unique)).toBe(true);
    expect(linkIndexes.some((idx) => idx.key.shortCode === 1 && idx.unique)).toBe(true);
    expect(rtIndexes.some((idx) => idx.key.expiresAt === 1 && idx.expireAfterSeconds === 0)).toBe(true);
    expect(sessionIndexes.some((idx) => idx.key.expiresAt === 1 && idx.expireAfterSeconds === 0)).toBe(
      true
    );
  });

  test('rejects non-linkora database names and wildcard CORS origins', () => {
    expect(() =>
      validateEnv({
        ...process.env,
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/linkora',
        MONGODB_DB_NAME: 'test',
        CLIENT_URL: 'https://linkora.vercel.app',
      })
    ).toThrow(/linkora/i);

    expect(() =>
      validateEnv({
        ...process.env,
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/linkora',
        MONGODB_DB_NAME: 'linkora',
        CLIENT_URL: '*',
      })
    ).toThrow(/CLIENT_URL/);
  });
});
