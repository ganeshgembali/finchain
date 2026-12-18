import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../src/config/env.js';
import { validEnv } from './helpers.js';

const issuesFor = (env: NodeJS.ProcessEnv) => {
  try {
    loadConfig(env);
  } catch (e) {
    expect(e).toBeInstanceOf(ConfigError);
    return (e as ConfigError).issues.join('\n');
  }
  throw new Error('expected loadConfig to throw');
};

describe('environment validation', () => {
  it('applies defaults', () => {
    const c = loadConfig(validEnv);
    expect(c).toMatchObject({
      PORT: 5000,
      API_PREFIX: '/api/v1',
      CORS_ORIGINS: ['http://localhost:3000'],
      ML_SERVICE_URL: 'http://localhost:8001',
    });
  });

  it('treats empty optional values as unset', () => {
    const c = loadConfig({ ...validEnv, IPFS_API_URL: '', CONTRACT_ADDRESS: '' });
    expect(c.IPFS_API_URL).toBeUndefined();
    expect(c.CONTRACT_ADDRESS).toBeUndefined();
  });

  it('rejects missing required variables', () => {
    const out = issuesFor({ NODE_ENV: 'test' });
    expect(out).toContain('MONGODB_URI');
    expect(out).toContain('JWT_ACCESS_SECRET');
    expect(out).toContain('JWT_REFRESH_SECRET');
  });

  it('rejects invalid values', () => {
    expect(issuesFor({ ...validEnv, PORT: 'abc' })).toContain('PORT');
    expect(issuesFor({ ...validEnv, PORT: '70000' })).toContain('PORT');
    expect(issuesFor({ ...validEnv, NODE_ENV: 'staging' })).toContain('NODE_ENV');
    expect(issuesFor({ ...validEnv, MONGODB_URI: 'http://x' })).toContain('MONGODB_URI');
    expect(issuesFor({ ...validEnv, API_PREFIX: 'api/v1' })).toContain('API_PREFIX');
    expect(issuesFor({ ...validEnv, FRONTEND_ORIGIN: 'not a url' })).toContain('FRONTEND_ORIGIN');
    expect(issuesFor({ ...validEnv, FRONTEND_ORIGIN: '*' })).toContain('FRONTEND_ORIGIN');
    expect(issuesFor({ ...validEnv, CONTRACT_ADDRESS: '0x123' })).toContain('CONTRACT_ADDRESS');
    expect(issuesFor({ ...validEnv, IPFS_API_URL: 'nope' })).toContain('IPFS_API_URL');
  });

  it('rejects short or identical JWT secrets', () => {
    expect(issuesFor({ ...validEnv, JWT_ACCESS_SECRET: 'short' })).toContain('JWT_ACCESS_SECRET');
    expect(issuesFor({ ...validEnv, JWT_REFRESH_SECRET: validEnv.JWT_ACCESS_SECRET })).toContain(
      'must differ',
    );
  });

  it('supports multiple CORS origins', () => {
    const c = loadConfig({ ...validEnv, FRONTEND_ORIGIN: 'http://localhost:3000, https://app.example.com/' });
    expect(c.CORS_ORIGINS).toEqual(['http://localhost:3000', 'https://app.example.com']);
  });

  it('never includes supplied secret values in error output', () => {
    const secret = 'super-secret-value-that-is-not-a-mongo-uri';
    const out = issuesFor({ ...validEnv, MONGODB_URI: secret, JWT_ACCESS_SECRET: 'short-secret' });
    expect(out).not.toContain(secret);
    expect(out).not.toContain('short-secret');
  });
});
