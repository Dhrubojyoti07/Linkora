const analyticsService = require('../services/analytics.service');
const { asyncHandler } = require('../utils/errors');

const getOverview = asyncHandler(async (req, res) => {
  const analytics = await analyticsService.getDashboardAnalytics({
    userId: req.user.id,
    ...req.query,
  });

  res.status(200).json({
    success: true,
    analytics,
  });
});

module.exports = {
  getOverview,
};
