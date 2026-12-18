import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { testApp } from './helpers.js';

describe('server startup / app wiring', () => {
  it('creates the app and serves the root document', async () => {
    const res = await request(testApp()).get('/');
    expect(res.status).toBe(200);
    expect(res.body.data.docs).toBe('/api/v1/docs');
  });

  it('sets security headers and hides x-powered-by', async () => {
    const res = await request(testApp()).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  it('echoes a valid X-Request-Id and replaces a malformed one', async () => {
    const app = testApp();
    const ok = await request(app).get('/api/v1/health').set('X-Request-Id', 'client-req-12345');
    expect(ok.headers['x-request-id']).toBe('client-req-12345');
    const bad = await request(app).get('/api/v1/health').set('X-Request-Id', 'x y<script>');
    expect(bad.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('allows only the configured CORS origin', async () => {
    const app = testApp();
    const allowed = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:3000');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');
    const denied = await request(app).get('/api/v1/health').set('Origin', 'http://evil.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rate limits excess requests', async () => {
    const app = testApp({ env: { RATE_LIMIT_MAX: '2' } });
    await request(app).get('/api/v1/health');
    await request(app).get('/api/v1/health');
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('GET /api/v1/health', () => {
  it('returns liveness', async () => {
    const res = await request(testApp({ dbUp: false })).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok' } });
    expect(typeof res.body.data.uptimeSeconds).toBe('number');
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });
});

describe('GET /api/v1/health/ready', () => {
  it('returns 200 when the database is up', async () => {
    const res = await request(testApp({ dbUp: true })).get('/api/v1/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'ready',
      checks: { database: 'up', application: 'up' },
    });
  });

  it('returns 503 when the database is down', async () => {
    const res = await request(testApp({ dbUp: false })).get('/api/v1/health/ready');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_READY');
    expect(res.body.error.details.checks.database).toBe('down');
  });

  it('returns 503 while shutting down', async () => {
    const res = await request(testApp({ shuttingDown: true })).get('/api/v1/health/ready');
    expect(res.status).toBe(503);
    expect(res.body.error.details.checks.application).toBe('down');
  });
});

describe('OpenAPI / Swagger UI', () => {
  it('serves Swagger UI', async () => {
    const res = await request(testApp()).get('/api/v1/docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('serves the OpenAPI 3.1 document with the health paths', async () => {
    const res = await request(testApp()).get('/api/v1/openapi.json');
    expect(res.body.openapi).toBe('3.1.0');
    expect(Object.keys(res.body.paths)).toEqual(expect.arrayContaining(['/health', '/health/ready']));
  });
});
