const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validateQuery } = require('../middleware/error.middleware');
const { apiRateLimiter } = require('../middleware/rateLimit.middleware');
const { analyticsQuerySchema } = require('../validators/analytics.validator');

const router = express.Router();

router.use(authenticate, apiRateLimiter);

router.get('/overview', validateQuery(analyticsQuerySchema), analyticsController.getOverview);

module.exports = router;
