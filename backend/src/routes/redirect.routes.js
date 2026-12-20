const express = require('express');
const redirectController = require('../controllers/redirect.controller');
const { validateBody } = require('../middleware/error.middleware');
const { redirectRateLimiter } = require('../middleware/rateLimit.middleware');
const { unlockLinkSchema } = require('../validators/link.validator');

const publicApiRouter = express.Router();
publicApiRouter.get('/links/:code', redirectRateLimiter, redirectController.getPublicLinkMeta);
publicApiRouter.post(
  '/links/:code/unlock',
  redirectRateLimiter,
  validateBody(unlockLinkSchema),
  redirectController.unlockPublicLink
);

const redirectRouter = express.Router();
redirectRouter.get('/:code', redirectRateLimiter, redirectController.handleRedirect);

module.exports = {
  publicApiRouter,
  redirectRouter,
};
