import { randomBytes } from 'node:crypto';
import { createApp } from '../src/app.js';
import type { MlClient } from '../src/integrations/ml/ml.types.js';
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
  opts: { dbUp?: boolean; shuttingDown?: boolean; env?: NodeJS.ProcessEnv; mlClient?: MlClient } = {},
) {
  const config = testConfig(opts.env);
  const repositories = createMemoryRepositories();
  const app = createApp({
    config,
    logger: createLogger(config),
    pingDatabase: async () => opts.dbUp ?? true,
    isShuttingDown: () => opts.shuttingDown ?? false,
    repositories,
    ...(opts.mlClient ? { mlClient: opts.mlClient } : {}),
  });
  return Object.assign(app, { repositories, config });
}

export const PASSWORD = 'Str0ng-Test-Pass1';

let counter = 0;
export const uniqueEmail = (prefix = 'user') => `${prefix}${++counter}@example.test`;

export type TestApp = ReturnType<typeof testApp>;
export type Role = 'BORROWER' | 'LENDER' | 'ADMIN' | 'AUDITOR';

export interface TestUser {
  id: string;
  token: string;
  auth: { Authorization: string };
}

/**
 * Creates a user of any role. BORROWER and LENDER go through public registration;
 * ADMIN and AUDITOR cannot self-register, so they are provisioned via the repository.
 */
export async function createUser(app: TestApp, role: Role): Promise<TestUser> {
  const { default: request } = await import('supertest');
  const email = uniqueEmail(role.toLowerCase());
  let res;
  if (role === 'BORROWER' || role === 'LENDER') {
    res = await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, name: 'Test', role });
  } else {
    const { argon2idHasher } = await import('../src/modules/auth/service/password.service.js');
    await app.repositories.users.create({ email, name: 'Test', role, passwordHash: await argon2idHasher.hash(PASSWORD) });
    res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  }
  const token = res.body.data.accessToken as string;
  return { id: res.body.data.user.id, token, auth: { Authorization: `Bearer ${token}` } };
}

export const validProfile = {
  monthlyIncome: 45000,
  existingMonthlyObligations: 5000,
  repaymentHistoryScore: 82,
  incomeStability: 75,
  cashFlowVariability: 30,
  employmentOrBusinessType: 'SELF_EMPLOYED',
};

export const validProduct = {
  productId: 'TEST-LOAN',
  name: 'Test Loan',
  description: 'Synthetic test product',
  minimumAmount: 10000,
  maximumAmount: 200000,
  minimumTenureMonths: 6,
  maximumTenureMonths: 36,
  interestRate: 9.5,
};
