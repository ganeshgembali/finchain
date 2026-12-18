import { randomBytes } from 'node:crypto';
import { createApp } from '../src/app.js';
import { loadConfig, type Config } from '../src/config/env.js';
import { createLogger } from '../src/utils/logger.js';
import { createMemoryRepositories } from './support/memoryRepositories.js';

export const validEnv = {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/udyamflow-test',
  JWT_ACCESS_SECRET: 'a'.repeat(40),
  JWT_REFRESH_SECRET: 'b'.repeat(40),
  IDENTITY_SIGNING_KEY: Buffer.alloc(32, 7).toString('base64'),
  AUTH_RATE_LIMIT_MAX: '1000',
  LOG_LEVEL: 'silent',
} satisfies NodeJS.ProcessEnv;

export const randomSeed = () => randomBytes(32).toString('base64');

export function testConfig(overrides: NodeJS.ProcessEnv = {}): Config {
  return loadConfig({ ...validEnv, ...overrides });
}

export function testApp(
  opts: { dbUp?: boolean; shuttingDown?: boolean; env?: NodeJS.ProcessEnv } = {},
) {
  const config = testConfig(opts.env);
  const repositories = createMemoryRepositories();
  const app = createApp({
    config,
    logger: createLogger(config),
    pingDatabase: async () => opts.dbUp ?? true,
    isShuttingDown: () => opts.shuttingDown ?? false,
    repositories,
  });
  return Object.assign(app, { repositories, config });
}

export const PASSWORD = 'Str0ng-Test-Pass1';

let counter = 0;
export const uniqueEmail = (prefix = 'user') => `${prefix}${++counter}@example.test`;
