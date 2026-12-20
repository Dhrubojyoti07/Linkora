const mongoose = require('mongoose');
const Link = require('../models/Link');
const ClickEvent = require('../models/ClickEvent');
const { AppError } = require('../utils/errors');

function resolveDateRange({ range = '30d', startDate, endDate }) {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));

  if (range === 'custom' && startDate && endDate) {
    const customStart = new Date(startDate);
    const customEnd = new Date(endDate);
    const startUtc = new Date(
      Date.UTC(
        customStart.getUTCFullYear(),
        customStart.getUTCMonth(),
        customStart.getUTCDate(),
        0,
        0,
        0,
        0
      )
    );
    const endUtc = new Date(
      Date.UTC(
        customEnd.getUTCFullYear(),
        customEnd.getUTCMonth(),
        customEnd.getUTCDate(),
        23,
        59,
        59,
        999
      )
    );
    return { start: startUtc, end: endUtc };
  }

  const daysMap = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
  };
  const days = daysMap[range] || 30;
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  start.setUTCHours(0, 0, 0, 0);

  return { start, end };
}

function generateDateBuckets(start, end) {
  const buckets = [];
  const cursor = new Date(start);
  const maxDays = 366;
  let count = 0;

  while (cursor <= end && count < maxDays) {
    const isoDate = cursor.toISOString().slice(0, 10);
    buckets.push(isoDate);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    count += 1;
  }

  return buckets;
}

async function getDashboardAnalytics({ userId, range = '30d', startDate, endDate, linkId }) {
  const ownerObjectId = new mongoose.Types.ObjectId(userId);
  let targetLinkObjectId = null;

  if (linkId) {
    const link = await Link.findById(linkId).lean();
    if (!link) {
      throw new AppError('Short link not found', 404, 'LINK_NOT_FOUND');
    }
    if (String(link.userId) !== String(userId)) {
      throw new AppError('You do not have permission to view analytics for this link', 403, 'FORBIDDEN');
    }
    targetLinkObjectId = new mongoose.Types.ObjectId(linkId);
  }

  const { start, end } = resolveDateRange({ range, startDate, endDate });
  const now = new Date();

  const eventMatch = {
    userId: ownerObjectId,
    clickedAt: { $gte: start, $lte: end },
    ...(targetLinkObjectId ? { linkId: targetLinkObjectId } : {}),
  };

  const linkMatch = {
    userId: ownerObjectId,
    ...(targetLinkObjectId ? { _id: targetLinkObjectId } : {}),
  };

  const [
    totalLinks,
    activeLinks,
    allTimeClicksAgg,
    rangeSummaryAgg,
    timeSeriesAgg,
    sourcesAgg,
    countriesAgg,
    devicesAgg,
  ] = await Promise.all([
    Link.countDocuments(linkMatch),
    Link.countDocuments({
      ...linkMatch,
      status: 'active',
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    }),
    Link.aggregate([
      { $match: linkMatch },
      { $group: { _id: null, totalClicks: { $sum: '$clickCount' } } },
    ]),
    ClickEvent.aggregate([
      { $match: eventMatch },
      {
        $group: {
          _id: null,
          clicksInRange: { $sum: 1 },
          uniqueVisitorsSet: { $addToSet: '$visitorHash' },
        },
      },
      {
        $project: {
          _id: 0,
          clicksInRange: 1,
          uniqueVisitors: { $size: '$uniqueVisitorsSet' },
        },
      },
    ]),
    ClickEvent.aggregate([
      { $match: eventMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' } },
          clicks: { $sum: 1 },
          visitors: { $addToSet: '$visitorHash' },
        },
      },
      {
        $project: {
          _id: 0,
          date: '$_id',
          clicks: 1,
          uniqueVisitors: { $size: '$visitors' },
        },
      },
      { $sort: { date: 1 } },
    ]),
    ClickEvent.aggregate([
      { $match: eventMatch },
      {
        $group: {
          _id: '$referrerDomain',
          clicks: { $sum: 1 },
        },
      },
      { $sort: { clicks: -1 } },
      { $limit: 6 },
      {
        $project: {
          _id: 0,
          source: '$_id',
          clicks: 1,
        },
      },
    ]),
    ClickEvent.aggregate([
      { $match: eventMatch },
      {
        $group: {
          _id: { country: '$country', countryCode: '$countryCode' },
          clicks: { $sum: 1 },
          visitors: { $addToSet: '$visitorHash' },
        },
      },
      { $sort: { clicks: -1 } },
      { $limit: 8 },
      {
        $project: {
          _id: 0,
          country: '$_id.country',
          countryCode: '$_id.countryCode',
          clicks: 1,
          uniqueVisitors: { $size: '$visitors' },
        },
      },
    ]),
    ClickEvent.aggregate([
      { $match: eventMatch },
      {
        $group: {
          _id: '$deviceType',
          clicks: { $sum: 1 },
        },
      },
      { $sort: { clicks: -1 } },
      {
        $project: {
          _id: 0,
          device: '$_id',
          clicks: 1,
        },
      },
    ]),
  ]);

  const totalAllTimeClicks = allTimeClicksAgg[0]?.totalClicks || 0;
  const clicksInRange = rangeSummaryAgg[0]?.clicksInRange || 0;
  const uniqueVisitorsInRange = rangeSummaryAgg[0]?.uniqueVisitors || 0;

  // Fill continuous daily buckets so charts always render complete date axes
  const timeSeriesMap = new Map(timeSeriesAgg.map((item) => [item.date, item]));
  const dateBuckets = generateDateBuckets(start, end);
  const clicksOverTime = dateBuckets.map((dateStr) => {
    const point = timeSeriesMap.get(dateStr);
    return {
      date: dateStr,
      clicks: point ? point.clicks : 0,
      uniqueVisitors: point ? point.uniqueVisitors : 0,
    };
  });

  const trafficSources = sourcesAgg.map((item) => ({
    source: item.source || 'Direct',
    clicks: item.clicks,
    percentage: clicksInRange > 0 ? Math.round((item.clicks / clicksInRange) * 1000) / 10 : 0,
  }));

  const deviceLabels = {
    desktop: 'Desktop',
    mobile: 'Mobile',
    tablet: 'Tablet',
    bot: 'Bot',
    other: 'Other',
  };

  const deviceAnalytics = devicesAgg.map((item) => ({
    device: deviceLabels[item.device] || 'Other',
    rawDevice: item.device || 'other',
    clicks: item.clicks,
    percentage: clicksInRange > 0 ? Math.round((item.clicks / clicksInRange) * 1000) / 10 : 0,
  }));

  return {
    range: {
      preset: range,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    },
    summary: {
      totalClicks: totalAllTimeClicks,
      clicksInRange,
      uniqueVisitors: uniqueVisitorsInRange,
      activeLinks,
      totalLinks,
      avgClicksPerLink: totalLinks > 0 ? Math.round((totalAllTimeClicks / totalLinks) * 10) / 10 : 0,
    },
    clicksOverTime,
    dailyClicks: clicksOverTime,
    trafficSources,
    topCountries: countriesAgg,
    deviceAnalytics,
  };
}

module.exports = {
  getDashboardAnalytics,
  resolveDateRange,
};
