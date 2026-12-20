const authService = require('../services/auth.service');
const {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} = require('../middleware/auth.middleware');
const { getCookieOptions, issueCsrfToken } = require('../middleware/csrf.middleware');
const { asyncHandler } = require('../utils/errors');
const { extractClientIp } = require('../utils/userAgent');

function setAuthCookies(res, { accessToken, refreshToken, accessMaxAgeMs, refreshMaxAgeMs }) {
  res.cookie(ACCESS_COOKIE_NAME, accessToken, getCookieOptions(accessMaxAgeMs));
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getCookieOptions(refreshMaxAgeMs));
}

function clearAuthCookies(res) {
  const clearOpts = getCookieOptions();
  delete clearOpts.maxAge;
  res.clearCookie(ACCESS_COOKIE_NAME, clearOpts);
  res.clearCookie(REFRESH_COOKIE_NAME, clearOpts);
}

function getRequestMeta(req) {
  return {
    ip: extractClientIp(req),
    userAgent: req.headers['user-agent'] || 'Unknown',
  };
}

const getCsrfToken = asyncHandler(async (req, res) => {
  const csrfToken = issueCsrfToken(req, res);
  res.status(200).json({
    success: true,
    csrfToken,
  });
});

const signup = asyncHandler(async (req, res) => {
  const result = await authService.signup({
    ...req.body,
    meta: getRequestMeta(req),
  });

  setAuthCookies(res, result);
  const csrfToken = issueCsrfToken(req, res);

  res.status(201).json({
    success: true,
    user: result.user,
    csrfToken,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login({
    ...req.body,
    meta: getRequestMeta(req),
  });

  setAuthCookies(res, result);
  const csrfToken = issueCsrfToken(req, res);

  res.status(200).json({
    success: true,
    user: result.user,
    csrfToken,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const result = await authService.refreshSession({
    rawRefreshToken,
    meta: getRequestMeta(req),
  });

  setAuthCookies(res, result);
  const csrfToken = issueCsrfToken(req, res);

  res.status(200).json({
    success: true,
    user: result.user,
    csrfToken,
  });
});

const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logout({ rawRefreshToken });
  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  res.status(200).json({
    success: true,
    user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.id, req.body);
  res.status(200).json({
    success: true,
    user,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, {
    ...req.body,
    currentFamilyId: req.sessionFamilyId,
  });
  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});

const listSessions = asyncHandler(async (req, res) => {
  const sessions = await authService.listActiveSessions(req.user.id, req.sessionFamilyId);
  res.status(200).json({
    success: true,
    sessions,
  });
});

const revokeSession = asyncHandler(async (req, res) => {
  await authService.revokeSession(req.user.id, req.params.sessionId);
  res.status(200).json({
    success: true,
    message: 'Session revoked successfully',
  });
});

module.exports = {
  getCsrfToken,
  signup,
  login,
  refresh,
  logout,
  me,
  updateProfile,
  changePassword,
  listSessions,
  revokeSession,
};
