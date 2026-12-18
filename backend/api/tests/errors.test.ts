import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createErrorHandler, notFoundHandler } from '../src/middleware/errorHandler.js';
import { requestId } from '../src/middleware/requestId.js';
import { validate } from '../src/middleware/validate.js';
import { AppError } from '../src/shared/errors.js';
import { createLogger } from '../src/utils/logger.js';
import { testApp } from './helpers.js';

function buildApp(isProduction = false) {
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.get('/app-error', () => {
    throw AppError.forbidden('nope');
  });
  app.get('/boom', () => {
    throw new Error('secret internal detail');
  });
  app.get('/async-boom', async () => {
    throw new Error('async detail');
  });
  app.post(
    '/items/:id',
    validate({
      params: z.object({ id: z.coerce.number().int() }),
      query: z.object({ dry: z.enum(['true', 'false']).default('false') }),
      body: z.object({ name: z.string().min(2), qty: z.coerce.number().int().positive() }).strict(),
    }),
    (req, res) => {
      res.json({ body: req.body, validated: res.locals.validated });
    },
  );
  app.use(notFoundHandler);
  app.use(createErrorHandler(createLogger({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }), isProduction));
  return app;
}

describe('central error handler', () => {
  it('formats AppError', async () => {
    const res = await request(buildApp()).get('/app-error');
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'FORBIDDEN', message: 'nope' },
    });
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });

  it('returns 404 envelope for unknown routes', async () => {
    const res = await request(testApp()).get('/api/v1/nothing');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 404 for planned, unimplemented endpoints', async () => {
    const res = await request(testApp()).post('/api/v1/auth/login').send({});
    expect(res.status).toBe(404);
  });

  it('shows internal messages outside production, including async errors', async () => {
    const sync = await request(buildApp(false)).get('/boom');
    expect(sync.status).toBe(500);
    expect(sync.body.error).toMatchObject({ code: 'INTERNAL_ERROR', message: 'secret internal detail' });
    const async_ = await request(buildApp(false)).get('/async-boom');
    expect(async_.status).toBe(500);
  });

  it('hides internal messages in production', async () => {
    const res = await request(buildApp(true)).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Internal server error');
    expect(JSON.stringify(res.body)).not.toContain('secret internal detail');
  });

  it('handles malformed JSON bodies', async () => {
    const res = await request(buildApp())
      .post('/items/1')
      .set('Content-Type', 'application/json')
      .send('{"bad":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('zod validation middleware', () => {
  it('passes valid input and exposes parsed values', async () => {
    const res = await request(buildApp()).post('/items/7').send({ name: 'ab', qty: '3' });
    expect(res.status).toBe(200);
    expect(res.body.body).toEqual({ name: 'ab', qty: 3 });
    expect(res.body.validated.params).toEqual({ id: 7 });
    expect(res.body.validated.query).toEqual({ dry: 'false' });
  });

  it('returns 400 with per-field details across body, params and query', async () => {
    const res = await request(buildApp()).post('/items/abc?dry=maybe').send({ name: 'a', qty: -1 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const locs = res.body.error.details.map((d: { location: string; path: string }) => `${d.location}.${d.path}`);
    expect(locs).toEqual(expect.arrayContaining(['params.id', 'query.dry', 'body.name', 'body.qty']));
  });

  it('rejects unknown keys on strict schemas', async () => {
    const res = await request(buildApp()).post('/items/1').send({ name: 'ab', qty: 1, role: 'admin' });
    expect(res.status).toBe(400);
  });
});
