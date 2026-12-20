const net = require('net');
const { env } = require('../config/env');

const RESERVED_SLUGS = new Set([
  'api',
  'auth',
  'login',
  'signup',
  'register',
  'logout',
  'dashboard',
  'links',
  'analytics',
  'settings',
  'health',
  'unlock',
  'admin',
  'assets',
  'static',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

function isPrivateOrBlockedIp(hostname) {
  const ipVersion = net.isIP(hostname);
  if (!ipVersion) {
    return false;
  }

  if (ipVersion === 6) {
    const lower = hostname.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80:')
    );
  }

  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) {
    return true;
  }

  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Cloud metadata & link-local
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;

  return false;
}

/**
 * Validate and normalize a destination URL.
 * Returns { valid: true, url } or { valid: false, error }.
 */
function validateDestinationUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, error: 'Destination URL is required' };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    return { valid: false, error: 'Destination URL must not exceed 2048 characters' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Please enter a valid URL including http:// or https://' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only http:// and https:// URLs are permitted' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes('.')) {
    if (env.isProduction || (hostname !== 'localhost' && !net.isIP(hostname))) {
      return { valid: false, error: 'Destination URL must contain a valid domain name' };
    }
  }

  if (hostname === '0.0.0.0' || hostname === '169.254.169.254') {
    return { valid: false, error: 'This destination host is not allowed' };
  }

  if (isPrivateOrBlockedIp(hostname)) {
    return { valid: false, error: 'Private or loopback IP destinations are not allowed' };
  }

  if (env.isProduction && (hostname === 'localhost' || hostname.endsWith('.local'))) {
    return { valid: false, error: 'Localhost URLs cannot be shortened in production' };
  }

  // Prevent shortening our own short-link host to avoid redirect loops
  try {
    const appUrl = new URL(env.appBaseUrl);
    if (parsed.host.toLowerCase() === appUrl.host.toLowerCase()) {
      return { valid: false, error: 'Cannot shorten a Linkora redirect URL' };
    }
  } catch {
    // Ignore invalid appBaseUrl parsing
  }

  return { valid: true, url: parsed.toString() };
}

function validateCustomAlias(alias) {
  if (!alias) {
    return { valid: true, alias: null };
  }

  const trimmed = String(alias).trim();
  if (trimmed.length < 3 || trimmed.length > 48) {
    return { valid: false, error: 'Custom alias must be between 3 and 48 characters' };
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Custom alias may only contain letters, numbers, hyphens, and underscores',
    };
  }

  if (RESERVED_SLUGS.has(trimmed.toLowerCase())) {
    return { valid: false, error: `"${trimmed}" is a reserved path and cannot be used` };
  }

  return { valid: true, alias: trimmed };
}

module.exports = {
  RESERVED_SLUGS,
  validateDestinationUrl,
  validateCustomAlias,
};
