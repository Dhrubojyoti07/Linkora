const { env } = require('../config/env');
const {
  generateSecureToken,
  createSignedCsrfToken,
  verifySignedCsrfToken,
} = require('../utils/crypto');
const { AppError } = require('../utils/errors');

const CSRF_SID_COOKIE = 'linkora_csrf_sid';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  };
}

/**
 * Ensure the client has a CSRF session binding cookie and return a signed token.
 */
function issueCsrfToken(req, res) {
  let bindingId = req.cookies?.[CSRF_SID_COOKIE];
  if (!bindingId || typeof bindingId !== 'string' || bindingId.length < 16) {
    bindingId = generateSecureToken(24);
    res.cookie(CSRF_SID_COOKIE, bindingId, getCookieOptions(24 * 60 * 60 * 1000));
  }
  return createSignedCsrfToken(bindingId);
}

/**
 * Middleware validating X-CSRF-Token on all state-changing API requests.
 */
function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const bindingId = req.cookies?.[CSRF_SID_COOKIE];
  const headerToken = req.headers['x-csrf-token'];

  if (!bindingId || !headerToken || !verifySignedCsrfToken(headerToken, bindingId)) {
    return next(
      new AppError(
        'Invalid or missing CSRF token. Please refresh and try again.',
        403,
        'CSRF_VALIDATION_FAILED'
      )
    );
  }

  return next();
}

module.exports = {
  CSRF_SID_COOKIE,
  getCookieOptions,
  issueCsrfToken,
  verifyCsrf,
};
