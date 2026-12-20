const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const { env } = require('./config/env');
const { checkDBHealth } = require('./config/db');
const { verifyCsrf } = require('./middleware/csrf.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const { AppError } = require('./utils/errors');

const authRoutes = require('./routes/auth.routes');
const linkRoutes = require('./routes/link.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const { publicApiRouter, redirectRouter } = require('./routes/redirect.routes');

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., server-to-server health checks, curl, browser redirects)
      if (!origin) {
        return callback(null, true);
      }
      const normalized = origin.replace(/\/+$/, '');
      if (env.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      console.warn(`[CORS] Blocked origin "${normalized}". Allowed: ${env.allowedOrigins.join(', ')}`);
      return callback(new AppError('Origin not allowed by CORS policy', 403, 'CORS_BLOCKED'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    maxAge: 86400,
  })
);

if (!env.isTest) {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '50kb' }));
app.use(cookieParser());

// Measured health endpoint for Render health checks & dashboard status
app.get('/health', async (_req, res) => {
  const dbHealth = await checkDBHealth();
  const isHealthy = dbHealth.connected && dbHealth.database === 'linkora';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'linkora-api',
    environment: env.nodeEnv,
    database: dbHealth.database,
    dbConnected: dbHealth.connected,
    dbLatencyMs: dbHealth.latencyMs,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Root informational endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    service: 'Linkora API',
    status: 'running',
    health: '/health',
  });
});

// Enforce CSRF protection on all state-changing /api requests
app.use('/api', verifyCsrf);

app.use('/api/auth', authRoutes);
app.use('/api/links', linkRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/public', publicApiRouter);

// Public short-link redirect handler (after /health and /api)
app.use('/', redirectRouter);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
