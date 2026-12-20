const express = require('express');
const linkController = require('../controllers/link.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validateBody, validateQuery } = require('../middleware/error.middleware');
const { apiRateLimiter } = require('../middleware/rateLimit.middleware');
const {
  createLinkSchema,
  updateLinkSchema,
  listLinksQuerySchema,
} = require('../validators/link.validator');

const router = express.Router();

router.use(authenticate, apiRateLimiter);

router.get('/', validateQuery(listLinksQuerySchema), linkController.listLinks);
router.post('/', validateBody(createLinkSchema), linkController.createLink);
router.get('/:id', linkController.getLink);
router.patch('/:id', validateBody(updateLinkSchema), linkController.updateLink);
router.delete('/:id', linkController.deleteLink);

module.exports = router;
