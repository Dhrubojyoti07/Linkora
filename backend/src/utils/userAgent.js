const { UAParser } = require('ua-parser-js');
const geoip = require('geoip-lite');

const COUNTRY_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });

function getCountryName(code) {
  if (!code || code === 'XX' || code.length !== 2) {
    return 'Unknown';
  }
  try {
    return COUNTRY_NAMES.of(code.toUpperCase()) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

function extractClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) {
    return realIp.trim();
  }
  return req.ip || req.socket?.remoteAddress || '0.0.0.0';
}

function parseDeviceInfo(userAgentStr) {
  const ua = String(userAgentStr || '');
  if (!ua) {
    return {
      deviceType: 'other',
      browser: 'Unknown',
      os: 'Unknown',
      deviceSummary: 'Unknown Device',
    };
  }

  if (/bot|crawler|spider|slurp|bingpreview|facebookexternalhit|whatsapp|curl|wget/i.test(ua)) {
    return {
      deviceType: 'bot',
      browser: 'Bot',
      os: 'Automated',
      deviceSummary: 'Automated Client',
    };
  }

  const parser = new UAParser(ua);
  const result = parser.getResult();
  const rawType = result.device?.type;

  let deviceType = 'desktop';
  if (rawType === 'mobile') {
    deviceType = 'mobile';
  } else if (rawType === 'tablet') {
    deviceType = 'tablet';
  } else if (rawType && !['desktop'].includes(rawType)) {
    deviceType = 'other';
  }

  const browser = result.browser?.name || 'Unknown';
  const os = result.os?.name || 'Unknown';
  const deviceSummary =
    browser !== 'Unknown' || os !== 'Unknown'
      ? `${browser} on ${os}`
      : 'Web Browser';

  return {
    deviceType,
    browser,
    os,
    deviceSummary,
  };
}

function parseGeoInfo(req, ip) {
  // Check CDN / proxy geo headers first (Cloudflare, Vercel, Render)
  const headerCountry =
    req.headers['cf-ipcountry'] ||
    req.headers['x-vercel-ip-country'] ||
    req.headers['x-country-code'];

  if (typeof headerCountry === 'string' && headerCountry.length === 2 && headerCountry !== 'XX') {
    const code = headerCountry.toUpperCase();
    const cityHeader = req.headers['x-vercel-ip-city'] || req.headers['cf-ipcity'];
    return {
      countryCode: code,
      country: getCountryName(code),
      city: typeof cityHeader === 'string' && cityHeader ? decodeURIComponent(cityHeader) : 'Unknown',
    };
  }

  const normalizedIp = String(ip || '').replace(/^::ffff:/, '');
  if (
    !normalizedIp ||
    normalizedIp === '127.0.0.1' ||
    normalizedIp === '::1' ||
    normalizedIp === '0.0.0.0'
  ) {
    return {
      countryCode: 'LO',
      country: 'Local / Direct',
      city: 'Localhost',
    };
  }

  const geo = geoip.lookup(normalizedIp);
  if (geo && geo.country) {
    return {
      countryCode: geo.country,
      country: getCountryName(geo.country),
      city: geo.city || 'Unknown',
    };
  }

  return {
    countryCode: 'XX',
    country: 'Unknown',
    city: 'Unknown',
  };
}

function parseReferrerInfo(req) {
  const rawReferrer = req.headers.referer || req.headers.referrer || '';
  if (!rawReferrer || typeof rawReferrer !== 'string') {
    return { referrer: 'Direct', referrerDomain: 'Direct' };
  }

  try {
    const parsed = new URL(rawReferrer);
    const domain = parsed.hostname.replace(/^www\./, '').toLowerCase() || 'Direct';
    return {
      referrer: rawReferrer.slice(0, 512),
      referrerDomain: domain,
    };
  } catch {
    return { referrer: 'Direct', referrerDomain: 'Direct' };
  }
}

module.exports = {
  extractClientIp,
  parseDeviceInfo,
  parseGeoInfo,
  parseReferrerInfo,
};
