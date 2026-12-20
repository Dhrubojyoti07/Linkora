let bcryptImpl;

try {
  bcryptImpl = require('bcrypt');
} catch {
  bcryptImpl = require('bcryptjs');
}

const SALT_ROUNDS = 12;

async function hashPassword(plainText) {
  return bcryptImpl.hash(plainText, SALT_ROUNDS);
}

async function verifyPassword(plainText, hash) {
  if (!plainText || !hash) {
    return false;
  }
  return bcryptImpl.compare(plainText, hash);
}

module.exports = {
  hashPassword,
  verifyPassword,
};
