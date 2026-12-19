import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createMlClient } from '../src/integrations/ml/ml.client.js';
import { createLogger } from '../src/utils/logger.js';
import { AppError } from '../src/shared/errors.js';
import { mlPrediction } from './fakeMl.js';

const features = {
  monthlyIncome: 45000, existingMonthlyObligations: 5000, requestedAmount: 100000, tenureMonths: 12,
  repaymentHistoryScore: 82, incomeStability: 75, cashFlowVariability: 30,
};
const TOKEN = 'shared-secret-token-123456';
const logger = createLogger({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });

interface Reply { status?: number; body?: unknown; raw?: string; delayMs?: number }
const servers: Server[] = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => { s.closeAllConnections(); s.close(r); })));
});

async function startServer(reply: (req: IncomingMessage, body: string) => Reply) {
  const seen: { headers: IncomingMessage['headers']; body: string; url?: string; method?: string }[] = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen.push({ headers: req.headers, body, url: req.url, method: req.method });
      const r = reply(req, body);
      setTimeout(() => {
        res.statusCode = r.status ?? 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(r.raw ?? JSON.stringify(r.body));
      }, r.delayMs ?? 0);
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  servers.push(server);
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, seen };
}

const client = (url: string, timeoutMs = 1000) => createMlClient({ baseUrl: url, token: TOKEN, timeoutMs, logger });
const ok = () => ({ body: { success: true, data: mlPrediction(features) } });
const rejects = async (p: Promise<unknown>) => {
  try { await p; } catch (e) { return e as AppError; }
  throw new Error('expected rejection');
};

describe('ML HTTP client (real HTTP against a local fake server)', () => {
  it('posts the features with the bearer token and request id, and returns the validated prediction', async () => {
    const { url, seen } = await startServer(ok);
    const result = await client(url + '/').predict(features, { requestId: 'req-abcdef123' });
    expect(result.assessment.riskCategory).toMatch(/LOW|MEDIUM|HIGH/);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ method: 'POST', url: '/predict' });
    expect(seen[0]!.headers.authorization).toBe(`Bearer ${TOKEN}`);
    expect(seen[0]!.headers['x-request-id']).toBe('req-abcdef123');
    expect(JSON.parse(seen[0]!.body)).toEqual(features);
  });

  it('maps connection failures to 503 ML_UNAVAILABLE without leaking the URL or token', async () => {
    const e = await rejects(client('http://127.0.0.1:1').predict(features));
    expect(e).toMatchObject({ statusCode: 503, code: 'ML_UNAVAILABLE' });
    expect(JSON.stringify(e.message)).not.toMatch(/127\.0\.0\.1|shared-secret/);
  });

  it('times out slow responses', async () => {
    const { url } = await startServer(() => ({ ...ok(), delayMs: 600 }));
    const started = Date.now();
    const e = await rejects(client(url, 150).predict(features));
    expect(e).toMatchObject({ statusCode: 503, code: 'ML_UNAVAILABLE' });
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('maps validation rejections to 422 ML_INPUT_REJECTED and keeps the details', async () => {
    const details = [{ location: 'body', path: 'monthlyIncome', message: 'Input should be greater than or equal to 1000' }];
    const { url } = await startServer(() => ({ status: 400, body: { success: false, error: { code: 'VALIDATION_ERROR', details } } }));
    const e = await rejects(client(url).predict(features));
    expect(e).toMatchObject({ statusCode: 422, code: 'ML_INPUT_REJECTED', details });
  });

  it('maps 401/403 from the ML service to 502 ML_AUTH_FAILED', async () => {
    for (const status of [401, 403]) {
      const { url } = await startServer(() => ({ status, body: { success: false, error: { code: 'UNAUTHORIZED' } } }));
      expect(await rejects(client(url).predict(features))).toMatchObject({ statusCode: 502, code: 'ML_AUTH_FAILED' });
    }
  });

  it('maps 503 (model not loaded) to ML_UNAVAILABLE and other errors to 502', async () => {
    const a = await startServer(() => ({ status: 503, body: { success: false, error: { code: 'MODEL_NOT_LOADED' } } }));
    expect(await rejects(client(a.url).predict(features))).toMatchObject({ statusCode: 503, code: 'ML_UNAVAILABLE' });
    const b = await startServer(() => ({ status: 500, body: { success: false, error: { code: 'INTERNAL_ERROR' } } }));
    expect(await rejects(client(b.url).predict(features))).toMatchObject({ statusCode: 502, code: 'ML_BAD_RESPONSE' });
  });

  it('rejects non-JSON and schema-violating responses', async () => {
    const html = await startServer(() => ({ raw: '<html>oops</html>' }));
    expect(await rejects(client(html.url).predict(features))).toMatchObject({ statusCode: 502, code: 'ML_INVALID_RESPONSE' });

    const bad = mlPrediction(features);
    const cases = [
      { ...bad, assessment: { ...bad.assessment, defaultProbability: 1.5 } },
      { ...bad, assessment: { ...bad.assessment, riskCategory: 'EXTREME' } },
      { ...bad, explanation: undefined },
      null,
    ];
    for (const data of cases) {
      const { url } = await startServer(() => ({ body: { success: true, data } }));
      expect(await rejects(client(url).predict(features))).toMatchObject({ statusCode: 502, code: 'ML_INVALID_RESPONSE' });
    }
  });

  it('does not follow redirects (the bearer token must not be forwarded)', async () => {
    const target = await startServer(ok);
    const { url } = await startServer(() => ({ status: 302 }));
    const redirecting = createServer((_req, res) => { res.statusCode = 302; res.setHeader('Location', target.url + '/predict'); res.end(); });
    await new Promise<void>((r) => redirecting.listen(0, '127.0.0.1', r));
    servers.push(redirecting);
    const e = await rejects(client(`http://127.0.0.1:${(redirecting.address() as AddressInfo).port}`).predict(features));
    expect(e).toBeInstanceOf(AppError);
    expect(target.seen).toHaveLength(0);
    void url;
  });
});
