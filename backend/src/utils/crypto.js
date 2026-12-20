const crypto = require('crypto');
const { env } = require('../config/env');

const BASE62_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function hashIp(ip) {
  const normalizedIp = String(ip || '0.0.0.0').trim();
  return crypto.createHmac('sha256', env.analyticsIpSalt).update(normalizedIp).digest('hex');
}

function hashVisitor(ip, userAgent) {
  const raw = `${String(ip || '0.0.0.0').trim()}|${String(userAgent || 'unknown').trim()}`;
  return crypto.createHmac('sha256', env.analyticsIpSalt).update(raw).digest('hex');
}

function generateSecureToken(bytes = 48) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function generateShortCode(length = 7) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const idx = crypto.randomInt(0, BASE62_ALPHABET.length);
    code += BASE62_ALPHABET[idx];
  }
  return code;
}

/**
 * Create an HMAC-signed CSRF token bound to a random nonce and timestamp.
 * Works reliably across cross-origin Vercel <-> Render deployments via
 * double-submit (HttpOnly CSRF secret cookie or signed nonce + X-CSRF-Token header).
 */
function createSignedCsrfToken(bindingId) {
  const nonce = crypto.randomBytes(24).toString('base64url');
  const issuedAt = Date.now().toString(36);
  const payload = `${bindingId}.${nonce}.${issuedAt}`;
  const signature = crypto
    .createHmac('sha256', env.csrfSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySignedCsrfToken(token, expectedBindingId) {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 4) {
    return false;
  }

  const [bindingId, nonce, issuedAt, providedSig] = parts;
  if (!bindingId || !nonce || !issuedAt || !providedSig) {
    return false;
  }

  if (bindingId !== expectedBindingId) {
    return false;
  }

  const issuedMs = parseInt(issuedAt, 36);
  if (Number.isNaN(issuedMs)) {
    return false;
  }

  // CSRF tokens expire after 24 hours
  const maxAgeMs = 24 * 60 * 60 * 1000;
  if (Date.now() - issuedMs > maxAgeMs) {
    return false;
  }

  const payload = `${bindingId}.${nonce}.${issuedAt}`;
  const expectedSig = crypto
    .createHmac('sha256', env.csrfSecret)
    .update(payload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

module.exports = {
  sha256,
  hashIp,
  hashVisitor,
  generateSecureToken,
  generateShortCode,
  createSignedCsrfToken,
  verifySignedCsrfToken,
};
