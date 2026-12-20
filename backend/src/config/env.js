const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

const REQUIRED_DB_NAME = 'linkora';

/**
 * Load environment variables from backend/.env if present (non-test environments).
 */
function loadDotenv() {
  if (process.env.NODE_ENV !== 'test') {
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  }
}

loadDotenv();

const isTest = process.env.NODE_ENV === 'test';
const isProd = process.env.NODE_ENV === 'production';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: isTest
      ? z.string().optional().default('')
      : z
          .string({ required_error: 'MONGODB_URI is required' })
          .min(1, 'MONGODB_URI must not be empty')
          .refine(
            (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
            'MONGODB_URI must be a valid MongoDB connection string'
          ),
    MONGODB_DB_NAME: z
      .string()
      .default(REQUIRED_DB_NAME)
      .refine(
        (val) => val === REQUIRED_DB_NAME,
        `MONGODB_DB_NAME must be explicitly set to "${REQUIRED_DB_NAME}" to maintain database isolation`
      ),
    JWT_ACCESS_SECRET: z
      .string({ required_error: 'JWT_ACCESS_SECRET is required' })
      .min(isProd ? 32 : 16, `JWT_ACCESS_SECRET must be at least ${isProd ? 32 : 16} characters`),
    JWT_REFRESH_SECRET: z
      .string({ required_error: 'JWT_REFRESH_SECRET is required' })
      .min(isProd ? 32 : 16, `JWT_REFRESH_SECRET must be at least ${isProd ? 32 : 16} characters`),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    CSRF_SECRET: z
      .string({ required_error: 'CSRF_SECRET is required' })
      .min(isProd ? 32 : 16, `CSRF_SECRET must be at least ${isProd ? 32 : 16} characters`),
    ANALYTICS_IP_SALT: isProd
      ? z
          .string({ required_error: 'ANALYTICS_IP_SALT is required in production' })
          .min(16, 'ANALYTICS_IP_SALT must be at least 16 characters')
      : z.string().default('linkora-dev-analytics-salt'),
    CLIENT_URL: z
      .string({ required_error: 'CLIENT_URL is required' })
      .min(1, 'CLIENT_URL must specify at least one allowed frontend origin')
      .default('http://localhost:5173'),
    APP_BASE_URL: z
      .string()
      .url('APP_BASE_URL must be a valid URL')
      .default(`http://localhost:${process.env.PORT || 5000}`),
    COOKIE_DOMAIN: z
      .string()
      .optional()
      .transform((val) => (val && val.trim().length > 0 ? val.trim() : undefined)),
  })
  .superRefine((data, ctx) => {
    if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must be independent from JWT_ACCESS_SECRET',
      });
    }

    if (isProd && data.MONGODB_URI.includes('localhost')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MONGODB_URI'],
        message: 'Production MONGODB_URI must not point to localhost; use MongoDB Atlas',
      });
    }

    const origins = data.CLIENT_URL.split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    if (origins.length === 0 || origins.includes('*')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CLIENT_URL'],
        message: 'CLIENT_URL must contain explicit origin URLs and never "*"',
      });
    }
  });

function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid backend environment configuration:\n${details}`);
  }

  const data = parsed.data;
  const parsedOrigins = data.CLIENT_URL.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const devLocalOrigins =
    data.NODE_ENV === 'development'
      ? ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174']
      : [];

  const allowedOrigins = Array.from(new Set([...parsedOrigins, ...devLocalOrigins]));

  return {
    nodeEnv: data.NODE_ENV,
    isProduction: data.NODE_ENV === 'production',
    isDevelopment: data.NODE_ENV === 'development',
    isTest: data.NODE_ENV === 'test',
    port: data.PORT,
    mongodbUri: data.MONGODB_URI,
    mongodbDbName: REQUIRED_DB_NAME,
    jwtAccessSecret: data.JWT_ACCESS_SECRET,
    jwtRefreshSecret: data.JWT_REFRESH_SECRET,
    jwtAccessExpiresIn: data.JWT_ACCESS_EXPIRES_IN,
    jwtRefreshExpiresIn: data.JWT_REFRESH_EXPIRES_IN,
    csrfSecret: data.CSRF_SECRET,
    analyticsIpSalt: data.ANALYTICS_IP_SALT,
    clientUrl: allowedOrigins[0],
    allowedOrigins,
    appBaseUrl: data.APP_BASE_URL.replace(/\/+$/, ''),
    cookieDomain: data.COOKIE_DOMAIN,
  };
}

const env = validateEnv();

module.exports = {
  env,
  validateEnv,
  REQUIRED_DB_NAME,
};
