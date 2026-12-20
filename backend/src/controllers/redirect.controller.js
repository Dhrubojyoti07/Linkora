const { env } = require('../config/env');
const linkService = require('../services/link.service');
const { asyncHandler } = require('../utils/errors');

function renderStatusHtml(title, message, statusCode) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — Linkora</title>
  <style>
    body { margin: 0; font-family: 'Inter', -apple-system, sans-serif; background: #F8FAFC; color: #0B0D12; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 24px; }
    .card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; max-width: 440px; width: 100%; padding: 32px; box-shadow: 0 10px 25px -5px rgba(11,13,18,0.06); text-align: center; }
    .badge { display: inline-block; font-size: 12px; font-weight: 600; color: #2563EB; background: #EFF6FF; border: 1px solid #BFDBFE; padding: 4px 10px; border-radius: 999px; margin-bottom: 14px; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { color: #64748B; font-size: 14px; line-height: 1.6; margin: 0 0 24px; }
    a { display: inline-block; background: #2563EB; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 10px 18px; border-radius: 10px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">HTTP ${statusCode}</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="${env.clientUrl}">Go to Linkora</a>
  </div>
</body>
</html>`;
}

const getPublicLinkMeta = asyncHandler(async (req, res) => {
  const link = await linkService.resolveShortCode(req.params.code);

  res.status(200).json({
    success: true,
    shortCode: link.shortCode,
    title: link.title || 'Protected Link',
    hasPassword: Boolean(link.hasPassword),
  });
});

const unlockPublicLink = asyncHandler(async (req, res) => {
  const link = await linkService.unlockProtectedLink(req.params.code, req.body.password);
  await linkService.recordClickEvent(link, req);

  res.status(200).json({
    success: true,
    redirectUrl: link.originalUrl,
  });
});

const handleRedirect = asyncHandler(async (req, res, next) => {
  const { code } = req.params;
  if (!code || code === 'favicon.ico') {
    return next();
  }

  let link;
  try {
    link = await linkService.resolveShortCode(code);
  } catch (err) {
    if (req.headers.accept && req.headers.accept.includes('text/html')) {
      const status = err.statusCode || 404;
      const heading =
        err.code === 'LINK_EXPIRED'
          ? 'This link has expired'
          : err.code === 'LINK_PAUSED'
            ? 'This link is currently paused'
            : 'Short link not found';
      return res.status(status).send(renderStatusHtml(heading, err.message, status));
    }
    throw err;
  }

  if (link.hasPassword) {
    const unlockUrl = `${env.clientUrl}/unlock/${encodeURIComponent(link.shortCode)}`;
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.status(401).json({
        success: false,
        code: 'PASSWORD_REQUIRED',
        message: 'This short link is password protected',
        unlockUrl,
      });
    }
    return res.redirect(302, unlockUrl);
  }

  await linkService.recordClickEvent(link, req);
  return res.redirect(302, link.originalUrl);
});

module.exports = {
  getPublicLinkMeta,
  unlockPublicLink,
  handleRedirect,
};
