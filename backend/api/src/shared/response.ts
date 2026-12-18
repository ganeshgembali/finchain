import type { Response } from 'express';
import type { PageMeta } from './pagination.js';

export interface SuccessBody<T> {
  success: true;
  data: T;
  message: string;
  requestId: string | undefined;
}

export interface ErrorBody {
  success: false;
  error: { code: string; message: string; details?: unknown };
  requestId: string | undefined;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  status = 200,
  message = 'Request completed successfully',
): Response {
  const body: SuccessBody<T> = { success: true, data, message, requestId: res.locals.requestId };
  return res.status(status).json(body);
}

export function sendPaginated<T>(res: Response, items: T[], meta: PageMeta): Response {
  return res.status(200).json({
    success: true,
    data: items,
    meta,
    message: 'Request completed successfully',
    requestId: res.locals.requestId,
  });
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): Response {
  const body: ErrorBody = {
    success: false,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
    requestId: res.locals.requestId,
  };
  return res.status(status).json(body);
}
