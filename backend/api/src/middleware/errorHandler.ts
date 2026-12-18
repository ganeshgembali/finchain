import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from 'pino';
import { AppError } from '../shared/errors.js';
import { sendError } from '../shared/response.js';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.path} not found`));
};

interface HttpLikeError {
  status?: number;
  statusCode?: number;
  type?: string;
}

export const createErrorHandler =
  (logger: Logger, isProduction: boolean): ErrorRequestHandler =>
  (err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof AppError) {
      return sendError(res, err.statusCode, err.code, err.message, err.details);
    }

    const e = err as HttpLikeError;
    // body-parser errors (malformed JSON, payload too large, ...)
    if (e.type === 'entity.parse.failed') {
      return sendError(res, 400, 'INVALID_JSON', 'Request body is not valid JSON');
    }
    if (e.type === 'entity.too.large') {
      return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
    }

    logger.error({ err, requestId: req.id }, 'Unhandled error');
    return sendError(
      res,
      500,
      'INTERNAL_ERROR',
      isProduction || !(err instanceof Error) ? 'Internal server error' : err.message,
    );
  };
