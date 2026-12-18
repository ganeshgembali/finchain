import { loadConfig, type Config } from '../src/config/env.js';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/utils/logger.js';

export const validEnv = {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/udyamflow-test',
  JWT_ACCESS_SECRET: 'a'.repeat(40),
  JWT_REFRESH_SECRET: 'b'.repeat(40),
} satisfies NodeJS.ProcessEnv;

export function testConfig(overrides: NodeJS.ProcessEnv = {}): Config {
  return loadConfig({ ...validEnv, ...overrides });
}

export function testApp(opts: { dbUp?: boolean; shuttingDown?: boolean; env?: NodeJS.ProcessEnv } = {}) {
  const config = testConfig(opts.env);
  return createApp({
    config,
    logger: createLogger(config),
    pingDatabase: async () => opts.dbUp ?? true,
    isShuttingDown: () => opts.shuttingDown ?? false,
  });
}
