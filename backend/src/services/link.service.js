const { env } = require('../config/env');
const Link = require('../models/Link');
const ClickEvent = require('../models/ClickEvent');
const { generateShortCode, hashIp, hashVisitor } = require('../utils/crypto');
const { hashPassword, verifyPassword } = require('../utils/password');
const { validateDestinationUrl, validateCustomAlias } = require('../utils/urlValidator');
const {
  extractClientIp,
  parseDeviceInfo,
  parseGeoInfo,
  parseReferrerInfo,
} = require('../utils/userAgent');
const { AppError } = require('../utils/errors');

function computeEffectiveStatus(link) {
  if (link.status === 'disabled') return 'disabled';
  if (link.status === 'paused') return 'paused';
  if (link.expiresAt && new Date(link.expiresAt).getTime() <= Date.now()) {
    return 'expired';
  }
  return 'active';
}

function serializeLink(linkDoc) {
  const obj = typeof linkDoc.toJSON === 'function' ? linkDoc.toJSON() : { ...linkDoc };
  delete obj.passwordHash;
  delete obj.__v;

  const effectiveStatus = computeEffectiveStatus(obj);
  return {
    id: String(obj._id),
    userId: String(obj.userId),
    originalUrl: obj.originalUrl,
    shortCode: obj.shortCode,
    shortUrl: `${env.appBaseUrl}/${obj.shortCode}`,
    isCustomAlias: Boolean(obj.isCustomAlias),
    title: obj.title || '',
    status: obj.status,
    effectiveStatus,
    expiresAt: obj.expiresAt || null,
    hasPassword: Boolean(obj.hasPassword),
    clickCount: obj.clickCount || 0,
    uniqueVisitorsCount: obj.uniqueVisitorsCount || 0,
    lastClickedAt: obj.lastClickedAt || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

async function generateUniqueShortCode() {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const length = attempt < 4 ? 7 : 8;
    const candidate = generateShortCode(length);
    const exists = await Link.exists({ shortCode: candidate });
    if (!exists) {
      return candidate;
    }
  }
  throw new AppError('Unable to allocate a unique short code. Please retry.', 503, 'CODE_GENERATION_FAILED');
}

async function createLink({ userId, originalUrl, customAlias, title, expiresAt, password }) {
  const urlCheck = validateDestinationUrl(originalUrl);
  if (!urlCheck.valid) {
    throw new AppError(urlCheck.error, 400, 'INVALID_URL');
  }

  let shortCode;
  let isCustomAlias = false;

  if (customAlias) {
    const aliasCheck = validateCustomAlias(customAlias);
    if (!aliasCheck.valid) {
      throw new AppError(aliasCheck.error, 400, 'INVALID_ALIAS');
    }
    const existingAlias = await Link.exists({ shortCode: aliasCheck.alias });
    if (existingAlias) {
      throw new AppError('This custom alias is already taken', 409, 'ALIAS_TAKEN');
    }
    shortCode = aliasCheck.alias;
    isCustomAlias = true;
  } else {
    shortCode = await generateUniqueShortCode();
  }

  let passwordHash = null;
  let hasPassword = false;
  if (password) {
    passwordHash = await hashPassword(password);
    hasPassword = true;
  }

  const link = await Link.create({
    userId,
    originalUrl: urlCheck.url,
    shortCode,
    isCustomAlias,
    title: title || '',
    expiresAt: expiresAt || null,
    passwordHash,
    hasPassword,
  });

  return serializeLink(link);
}

async function listLinks({ userId, page = 1, limit = 10, search = '', status = 'all', sortBy = 'createdAt', sortOrder = 'desc' }) {
  const filter = { userId };
  const now = new Date();

  if (status === 'active') {
    filter.status = 'active';
    filter.$or = [{ expiresAt: null }, { expiresAt: { $gt: now } }];
  } else if (status === 'paused') {
    filter.status = 'paused';
  } else if (status === 'disabled') {
    filter.status = 'disabled';
  } else if (status === 'expired') {
    filter.expiresAt = { $lte: now };
  }

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const searchCondition = [{ title: regex }, { shortCode: regex }, { originalUrl: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
      delete filter.$or;
    } else {
      filter.$or = searchCondition;
    }
  }

  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sortMap = {
    createdAt: { createdAt: sortDirection },
    clickCount: { clickCount: sortDirection, createdAt: -1 },
    lastClickedAt: { lastClickedAt: sortDirection, createdAt: -1 },
    title: { title: sortDirection, createdAt: -1 },
  };

  const skip = (page - 1) * limit;

  const [links, total] = await Promise.all([
    Link.find(filter)
      .sort(sortMap[sortBy] || sortMap.createdAt)
      .skip(skip)
      .limit(limit)
      .lean(),
    Link.countDocuments(filter),
  ]);

  return {
    items: links.map(serializeLink),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getOwnedLinkOrThrow(userId, linkId) {
  const link = await Link.findById(linkId);
  if (!link) {
    throw new AppError('Short link not found', 404, 'LINK_NOT_FOUND');
  }
  if (String(link.userId) !== String(userId)) {
    throw new AppError('You do not have permission to access this link', 403, 'FORBIDDEN');
  }
  return link;
}

async function getLinkById(userId, linkId) {
  const link = await getOwnedLinkOrThrow(userId, linkId);
  return serializeLink(link);
}

async function updateLink(userId, linkId, updates) {
  const link = await getOwnedLinkOrThrow(userId, linkId);

  if (updates.originalUrl !== undefined) {
    const urlCheck = validateDestinationUrl(updates.originalUrl);
    if (!urlCheck.valid) {
      throw new AppError(urlCheck.error, 400, 'INVALID_URL');
    }
    link.originalUrl = urlCheck.url;
  }

  if (updates.customAlias !== undefined && updates.customAlias !== link.shortCode) {
    const aliasCheck = validateCustomAlias(updates.customAlias);
    if (!aliasCheck.valid) {
      throw new AppError(aliasCheck.error, 400, 'INVALID_ALIAS');
    }
    const existingAlias = await Link.exists({
      shortCode: aliasCheck.alias,
      _id: { $ne: link._id },
    });
    if (existingAlias) {
      throw new AppError('This custom alias is already taken', 409, 'ALIAS_TAKEN');
    }
    link.shortCode = aliasCheck.alias;
    link.isCustomAlias = true;
  }

  if (updates.title !== undefined) {
    link.title = updates.title;
  }

  if (updates.status !== undefined) {
    link.status = updates.status;
  }

  if (updates.expiresAt !== undefined) {
    link.expiresAt = updates.expiresAt;
  }

  if (updates.removePassword) {
    link.passwordHash = null;
    link.hasPassword = false;
  } else if (updates.password && updates.password.length >= 4) {
    link.passwordHash = await hashPassword(updates.password);
    link.hasPassword = true;
  }

  await link.save();
  return serializeLink(link);
}

async function deleteLink(userId, linkId) {
  const link = await getOwnedLinkOrThrow(userId, linkId);
  await Promise.all([
    ClickEvent.deleteMany({ linkId: link._id, userId: link.userId }),
    Link.deleteOne({ _id: link._id }),
  ]);
}

async function resolveShortCode(shortCode) {
  const link = await Link.findOne({ shortCode }).select('+passwordHash');
  if (!link) {
    throw new AppError('Short link not found', 404, 'LINK_NOT_FOUND');
  }

  if (link.status === 'paused') {
    throw new AppError('This short link has been paused by its owner', 410, 'LINK_PAUSED');
  }

  if (link.status === 'disabled') {
    throw new AppError('This short link is disabled', 410, 'LINK_DISABLED');
  }

  if (link.expiresAt && link.expiresAt.getTime() <= Date.now()) {
    throw new AppError('This short link has expired', 410, 'LINK_EXPIRED');
  }

  // Re-validate destination URL at redirect time as defense-in-depth
  const urlCheck = validateDestinationUrl(link.originalUrl);
  if (!urlCheck.valid) {
    throw new AppError('Destination URL is no longer valid', 400, 'INVALID_DESTINATION');
  }

  return link;
}

async function unlockProtectedLink(shortCode, password) {
  const link = await resolveShortCode(shortCode);

  if (!link.hasPassword || !link.passwordHash) {
    return link;
  }

  const isMatch = await verifyPassword(password, link.passwordHash);
  if (!isMatch) {
    throw new AppError('Incorrect link password', 401, 'INVALID_LINK_PASSWORD');
  }

  return link;
}

async function recordClickEvent(link, req) {
  const ip = extractClientIp(req);
  const userAgent = req.headers['user-agent'] || '';
  const ipHash = hashIp(ip);
  const visitorHash = hashVisitor(ip, userAgent);

  const { deviceType, browser, os } = parseDeviceInfo(userAgent);
  const { country, countryCode, city } = parseGeoInfo(req, ip);
  const { referrer, referrerDomain } = parseReferrerInfo(req);

  const alreadyVisited = await ClickEvent.exists({
    linkId: link._id,
    visitorHash,
  });

  const now = new Date();
  await Promise.all([
    ClickEvent.create({
      linkId: link._id,
      userId: link.userId,
      shortCode: link.shortCode,
      clickedAt: now,
      ipHash,
      visitorHash,
      country,
      countryCode,
      city,
      deviceType,
      browser,
      os,
      referrer,
      referrerDomain,
    }),
    Link.updateOne(
      { _id: link._id },
      {
        $inc: {
          clickCount: 1,
          uniqueVisitorsCount: alreadyVisited ? 0 : 1,
        },
        $set: { lastClickedAt: now },
      }
    ),
  ]);
}

module.exports = {
  createLink,
  listLinks,
  getLinkById,
  updateLink,
  deleteLink,
  resolveShortCode,
  unlockProtectedLink,
  recordClickEvent,
  serializeLink,
};
