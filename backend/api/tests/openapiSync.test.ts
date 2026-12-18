import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadOpenApiDocument } from '../src/config/openapi.js';
import { testApp } from './helpers.js';

type Operation = { 'x-status'?: string; responses?: Record<string, unknown> };
const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

const spec = loadOpenApiDocument() as {
  paths: Record<string, Record<string, Operation>>;
};

const ops = Object.entries(spec.paths).flatMap(([path, item]) =>
  METHODS.filter((m) => item[m]).map((method) => ({
    method,
    path,
    planned: item[method]!['x-status'] === 'planned',
  })),
);

/** 404 from the router's catch-all has a message starting "Route ". */
const isRouteMissing = (res: request.Response) =>
  res.status === 404 && String(res.body?.error?.message ?? '').startsWith('Route ');

const fill = (p: string) =>
  p.replace(/\{[^}]+\}/g, '665f1c2e8b3a4d0012a1b2c3');

describe('OpenAPI contract stays in sync with the implementation', () => {
  const app = testApp();

  it('has implemented and planned operations', () => {
    expect(ops.some((o) => !o.planned)).toBe(true);
    expect(ops.some((o) => o.planned)).toBe(true);
  });

  for (const op of ops.filter((o) => !o.planned)) {
    it(`implemented: ${op.method.toUpperCase()} ${op.path} is routed`, async () => {
      const res = await request(app)[op.method](`/api/v1${fill(op.path)}`).send({});
      expect(isRouteMissing(res)).toBe(false);
    });
  }

  for (const op of ops.filter((o) => o.planned)) {
    it(`planned: ${op.method.toUpperCase()} ${op.path} is not yet routed`, async () => {
      const res = await request(app)[op.method](`/api/v1${fill(op.path)}`).send({});
      expect(isRouteMissing(res)).toBe(true);
    });
  }
});
