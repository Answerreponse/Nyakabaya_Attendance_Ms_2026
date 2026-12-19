import rateLimit from 'express-rate-limit';
import config from '../config/env.js';

const windowMs = config.rateLimit.windowMinutes * 60 * 1000;

export const globalLimiter = rateLimit({
  windowMs,
  max: config.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

export const loginLimiter = rateLimit({
  windowMs,
  max: config.rateLimit.loginMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.',
  },
});

export const sensitiveActionLimiter = rateLimit({
  windowMs,
  max: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

export default { globalLimiter, loginLimiter, sensitiveActionLimiter };
