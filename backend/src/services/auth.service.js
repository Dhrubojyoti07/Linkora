const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const Session = require('../models/Session');
const { hashPassword, verifyPassword } = require('../utils/password');
const { generateSecureToken, sha256, hashIp } = require('../utils/crypto');
const { parseDeviceInfo } = require('../utils/userAgent');
const { AppError } = require('../utils/errors');

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ACCESS_TTL_MS = 15 * 60 * 1000;

const AVATAR_PALETTE = ['#2563EB', '#14B8A6', '#0EA5E9', '#6366F1', '#0F766E', '#1D4ED8'];

function signAccessToken(user, familyId) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      fid: familyId,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

async function createSessionAndTokens(user, meta = {}) {
  const familyId = generateSecureToken(24);
  const rawRefreshToken = generateSecureToken(48);
  const tokenHash = sha256(rawRefreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);
  const ipHash = hashIp(meta.ip);
  const { deviceSummary } = parseDeviceInfo(meta.userAgent);

  const session = await Session.create({
    userId: user._id,
    familyId,
    userAgent: String(meta.userAgent || 'Unknown').slice(0, 300),
    deviceSummary,
    ipHash,
    lastActiveAt: new Date(),
    expiresAt,
  });

  await RefreshToken.create({
    userId: user._id,
    sessionId: session._id,
    tokenHash,
    familyId,
    expiresAt,
    createdByIpHash: ipHash,
    userAgent: String(meta.userAgent || 'Unknown').slice(0, 300),
  });

  const accessToken = signAccessToken(user, familyId);

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    familyId,
    accessMaxAgeMs: ACCESS_TTL_MS,
    refreshMaxAgeMs: REFRESH_TTL_MS,
  };
}

async function signup({ name, email, password, meta }) {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(password);
  const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

  const user = await User.create({
    name,
    email,
    passwordHash,
    avatarColor,
    lastLoginAt: new Date(),
  });

  const tokens = await createSessionAndTokens(user, meta);

  return {
    user: user.toJSON(),
    ...tokens,
  };
}

async function login({ email, password, meta }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await verifyPassword(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await createSessionAndTokens(user, meta);

  return {
    user: user.toJSON(),
    ...tokens,
  };
}

/**
 * Rotate refresh token and detect token reuse.
 */
async function refreshSession({ rawRefreshToken, meta = {} }) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token missing', 401, 'REFRESH_TOKEN_MISSING');
  }

  const tokenHash = sha256(rawRefreshToken);
  const existingToken = await RefreshToken.findOne({ tokenHash });

  if (!existingToken) {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  // Token reuse detection: revoke the whole session family
  if (existingToken.revokedAt) {
    const now = new Date();
    await Promise.all([
      RefreshToken.updateMany(
        { familyId: existingToken.familyId, revokedAt: null },
        { $set: { revokedAt: now } }
      ),
      Session.updateOne(
        { familyId: existingToken.familyId, revokedAt: null },
        { $set: { revokedAt: now } }
      ),
    ]);
    throw new AppError(
      'Refresh token reuse detected. Session revoked for security.',
      401,
      'REFRESH_TOKEN_REUSED'
    );
  }

  if (existingToken.expiresAt.getTime() <= Date.now()) {
    const now = new Date();
    existingToken.revokedAt = now;
    await existingToken.save();
    await Session.updateOne(
      { _id: existingToken.sessionId, revokedAt: null },
      { $set: { revokedAt: now } }
    );
    throw new AppError('Refresh token has expired', 401, 'REFRESH_TOKEN_EXPIRED');
  }

  const [session, user] = await Promise.all([
    Session.findById(existingToken.sessionId),
    User.findById(existingToken.userId),
  ]);

  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
    throw new AppError('Session has been revoked', 401, 'SESSION_REVOKED');
  }

  if (!user || !user.isActive) {
    throw new AppError('Account not found or inactive', 401, 'UNAUTHORIZED');
  }

  // Rotate token
  const newRawRefreshToken = generateSecureToken(48);
  const newTokenHash = sha256(newRawRefreshToken);
  const now = new Date();
  const newExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  existingToken.revokedAt = now;
  existingToken.replacedByTokenHash = newTokenHash;
  await existingToken.save();

  await RefreshToken.create({
    userId: user._id,
    sessionId: session._id,
    tokenHash: newTokenHash,
    familyId: existingToken.familyId,
    expiresAt: newExpiresAt,
    createdByIpHash: hashIp(meta.ip),
    userAgent: String(meta.userAgent || 'Unknown').slice(0, 300),
  });

  session.lastActiveAt = now;
  session.expiresAt = newExpiresAt;
  await session.save();

  const accessToken = signAccessToken(user, existingToken.familyId);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken: newRawRefreshToken,
    familyId: existingToken.familyId,
    accessMaxAgeMs: ACCESS_TTL_MS,
    refreshMaxAgeMs: REFRESH_TTL_MS,
  };
}

async function logout({ rawRefreshToken }) {
  if (!rawRefreshToken) {
    return;
  }

  const tokenHash = sha256(rawRefreshToken);
  const tokenDoc = await RefreshToken.findOne({ tokenHash }).lean();
  if (!tokenDoc) {
    return;
  }

  const now = new Date();
  await Promise.all([
    RefreshToken.updateMany(
      { familyId: tokenDoc.familyId, revokedAt: null },
      { $set: { revokedAt: now } }
    ),
    Session.updateOne(
      { familyId: tokenDoc.familyId, revokedAt: null },
      { $set: { revokedAt: now } }
    ),
  ]);
}

async function getProfile(userId) {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }
  return user;
}

async function updateProfile(userId, { name, avatarColor }) {
  const updates = { name };
  if (avatarColor) {
    updates.avatarColor = avatarColor;
  }

  const user = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true });
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }
  return user.toJSON();
}

async function changePassword(userId, { currentPassword, newPassword, currentFamilyId }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  const isMatch = await verifyPassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  // Revoke all other sessions on password change
  const now = new Date();
  const familyFilter = currentFamilyId ? { familyId: { $ne: currentFamilyId } } : {};
  await Promise.all([
    RefreshToken.updateMany(
      { userId: user._id, revokedAt: null, ...familyFilter },
      { $set: { revokedAt: now } }
    ),
    Session.updateMany(
      { userId: user._id, revokedAt: null, ...familyFilter },
      { $set: { revokedAt: now } }
    ),
  ]);
}

async function listActiveSessions(userId, currentFamilyId) {
  const now = new Date();
  const sessions = await Session.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: now },
  })
    .sort({ lastActiveAt: -1 })
    .lean();

  return sessions.map((s) => ({
    id: String(s._id),
    deviceSummary: s.deviceSummary,
    lastActiveAt: s.lastActiveAt,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    isCurrent: Boolean(currentFamilyId && s.familyId === currentFamilyId),
  }));
}

async function revokeSession(userId, sessionId) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError('Session not found', 404, 'NOT_FOUND');
  }

  if (String(session.userId) !== String(userId)) {
    throw new AppError('You do not have permission to revoke this session', 403, 'FORBIDDEN');
  }

  const now = new Date();
  session.revokedAt = now;
  await session.save();

  await RefreshToken.updateMany(
    { familyId: session.familyId, revokedAt: null },
    { $set: { revokedAt: now } }
  );
}

module.exports = {
  signup,
  login,
  refreshSession,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  listActiveSessions,
  revokeSession,
};
