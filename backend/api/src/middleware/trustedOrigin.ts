import type { RequestHandler } from 'express';
import { AppError } from '../shared/errors.js';

/**
 * CSRF defence for cookie-authenticated endpoints (refresh, logout): when the browser
 * sends an Origin header it must be one of the allowed frontend origins. This is in
 * addition to the SameSite cookie attribute.
 */
export const requireTrustedOrigin =
  (allowed: string[]): RequestHandler =>
  (req, _res, next) => {
    const origin = req.header('origin');
    if (origin && !allowed.includes(origin)) {
      return next(new AppError(403, 'UNTRUSTED_ORIGIN', 'Request origin is not allowed'));
    }
    next();
  };
