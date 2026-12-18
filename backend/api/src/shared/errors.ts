export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, 'BAD_REQUEST', message, details);
  }
  static validation(details: unknown) {
    return new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details);
  }
  static unauthorized(message = 'Authentication required') {
    return new AppError(401, 'UNAUTHORIZED', message);
  }
  static forbidden(message = 'Access denied') {
    return new AppError(403, 'FORBIDDEN', message);
  }
  static conflict(message: string, code = 'CONFLICT') {
    return new AppError(409, code, message);
  }
  static notFound(message = 'Resource not found') {
    return new AppError(404, 'NOT_FOUND', message);
  }
}

/** Thrown by repositories when a unique index is violated. */
export class DuplicateKeyError extends Error {
  constructor(public readonly field: string) {
    super(`Duplicate value for ${field}`);
    this.name = 'DuplicateKeyError';
  }
}

export const isMongoDuplicateKey = (err: unknown): err is { code: number; keyPattern?: object } =>
  typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000;

/** Best-effort name of the field that violated a unique index (keyPattern, keyValue or message). */
export function duplicateKeyField(err: unknown, candidates: string[], fallback: string): string {
  const e = err as { keyPattern?: object; keyValue?: object; message?: string };
  const keys = Object.keys(e.keyPattern ?? e.keyValue ?? {});
  const fromKeys = candidates.find((c) => keys.includes(c));
  if (fromKeys) return fromKeys;
  return candidates.find((c) => String(e.message ?? '').includes(c)) ?? fallback;
}
