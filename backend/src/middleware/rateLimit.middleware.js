const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const skipInTest = () => env.isTest;

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many authentication attempts. Please try again shortly.',
  },
});

const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Rate limit exceeded. Please slow down.',
  },
});

const redirectRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many redirect requests. Please try again shortly.',
  },
});

module.exports = {
  authRateLimiter,
  apiRateLimiter,
  redirectRateLimiter,
};
