import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/env.js';
import { validEnv } from './helpers.js';

describe('ML environment settings', () => {
  it('has the token unset by default and a 5s timeout', () => {
    const c = loadConfig(validEnv);
    expect(c.ML_SERVICE_TOKEN).toBeUndefined();
    expect(c.ML_TIMEOUT_MS).toBe(5000);
    expect(c.ML_SERVICE_URL).toBe('http://localhost:8001');
  });
  it('accepts a token and timeout, and treats an empty token as unset', () => {
    const c = loadConfig({ ...validEnv, ML_SERVICE_TOKEN: 'x'.repeat(24), ML_TIMEOUT_MS: '2000' });
    expect(c.ML_SERVICE_TOKEN).toHaveLength(24);
    expect(c.ML_TIMEOUT_MS).toBe(2000);
    expect(loadConfig({ ...validEnv, ML_SERVICE_TOKEN: '' }).ML_SERVICE_TOKEN).toBeUndefined();
  });
  it('rejects short tokens and out-of-range timeouts without echoing the token', () => {
    for (const bad of [{ ML_SERVICE_TOKEN: 'short-secret' }, { ML_TIMEOUT_MS: '10' }, { ML_TIMEOUT_MS: '999999' }, { ML_SERVICE_URL: 'not a url' }]) {
      expect(() => loadConfig({ ...validEnv, ...bad })).toThrow(/ML_/);
    }
    try { loadConfig({ ...validEnv, ML_SERVICE_TOKEN: 'short-secret' }); } catch (e) { expect(String(e)).not.toContain('short-secret'); }
  });
});
