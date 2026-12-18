import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../shared/errors.js';

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Validates request parts with Zod. Parsed (coerced, stripped) values are
 * stored in `res.locals.validated`; `req.body` is also replaced with the parsed
 * body. Express 5 makes `req.query` read-only, so read it from locals.
 */
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, res, next) => {
    const validated: Record<string, unknown> = {};
    const issues: { location: string; path: string; message: string }[] = [];

    for (const location of ['params', 'query', 'body'] as const) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) {
        validated[location] = result.data;
      } else {
        for (const i of result.error.issues) {
          issues.push({ location, path: i.path.join('.'), message: i.message });
        }
      }
    }

    if (issues.length) return next(AppError.validation(issues));
    if ('body' in validated) req.body = validated.body;
    res.locals.validated = validated;
    next();
  };
