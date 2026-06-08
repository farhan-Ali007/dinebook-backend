const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';
const isDisabled = process.env.DISABLE_RATE_LIMIT === 'true';

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000;

const getMax = (envKey, productionDefault, developmentDefault) => {
  if (process.env[envKey]) return Number(process.env[envKey]);
  return isDev ? developmentDefault : productionDefault;
};

const standardHandler = (_req, res) => {
  res.status(429).json({
    success: false,
    message: 'Too many requests. Please try again later.',
  });
};

const authHandler = (_req, res) => {
  res.status(429).json({
    success: false,
    message: 'Too many login attempts. Please try again in a few minutes.',
  });
};

const noopLimiter = (_req, _res, next) => next();

const skipIfDisabled = () => isDisabled;

const apiLimiter = isDisabled
  ? noopLimiter
  : rateLimit({
      windowMs,
      max: getMax('RATE_LIMIT_MAX', 100, 1000),
      standardHeaders: true,
      legacyHeaders: false,
      handler: standardHandler,
      skip: (req) => {
        const path = req.originalUrl.split('?')[0];
        if (path === '/api/health' || path.startsWith('/api/docs')) return true;
        // Auth has its own limiter — avoid double-counting login/register/me
        if (path.startsWith('/api/auth')) return true;
        return false;
      },
    });

const authLimiter = isDisabled
  ? noopLimiter
  : rateLimit({
      windowMs,
      max: getMax('AUTH_RATE_LIMIT_MAX', 15, 100),
      standardHeaders: true,
      legacyHeaders: false,
      skipSuccessfulRequests: true,
      handler: authHandler,
    });

const bookingCreateLimiter = isDisabled
  ? noopLimiter
  : rateLimit({
      windowMs,
      max: getMax('BOOKING_RATE_LIMIT_MAX', 20, 100),
      standardHeaders: true,
      legacyHeaders: false,
      handler: standardHandler,
    });

module.exports = { apiLimiter, authLimiter, bookingCreateLimiter, skipIfDisabled };
