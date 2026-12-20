const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const User = require('../models/User');
const { AppError, asyncHandler } = require('../utils/errors');

const ACCESS_COOKIE_NAME = 'linkora_access';
const REFRESH_COOKIE_NAME = 'linkora_refresh';

/**
 * Verify JWT access token from HttpOnly cookie (primary) or Bearer header.
 * Attaches authenticated user to req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  let token = req.cookies?.[ACCESS_COOKIE_NAME];

  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }

  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtAccessSecret);
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    throw new AppError('Session token is invalid or expired', 401, code);
  }

  const user = await User.findById(decoded.sub).lean();
  if (!user || !user.isActive) {
    throw new AppError('Account not found or inactive', 401, 'UNAUTHORIZED');
  }

  req.user = {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    avatarColor: user.avatarColor,
  };
  req.sessionFamilyId = decoded.fid || null;

  next();
});

/**
 * Role-based authorization guard.
 */
function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions for this resource', 403, 'FORBIDDEN'));
    }

    return next();
  };
}

module.exports = {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  authenticate,
  requireRole,
};
