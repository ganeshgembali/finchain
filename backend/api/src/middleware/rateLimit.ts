import { rateLimit } from 'express-rate-limit';
import type { Config } from '../config/env.js';
import { sendError } from '../shared/response.js';

export const createRateLimiter = (config: Pick<Config, 'RATE_LIMIT_WINDOW_MS' | 'RATE_LIMIT_MAX'>) =>
  rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    limit: config.RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) =>
      sendError(res, 429, 'RATE_LIMITED', 'Too many requests, please try again later'),
  });

/** Stricter limiter for credential endpoints (login, register, refresh, change-password). */
export const createAuthRateLimiter = (config: Pick<Config, 'AUTH_RATE_LIMIT_MAX'>) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.AUTH_RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) =>
      sendError(res, 429, 'RATE_LIMITED', 'Too many attempts, please try again later'),
  });
