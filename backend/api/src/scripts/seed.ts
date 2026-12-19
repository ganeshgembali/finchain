/**
 * Development seed: creates one demo account per role.
 *
 *   SEED_DEMO_PASSWORD='<choose a strong password>' npm run seed:demo
 *
 * The password comes from the environment and is never stored in the repository.
 * Existing accounts are left untouched, so the script is safe to re-run.
 * Refuses to run when NODE_ENV=production.
 */
import { ConfigError, loadConfig } from '../config/env.js';
import { createContainer, createMongoRepositories } from '../container.js';
import { connectDatabase, disconnectDatabase } from '../database/mongo.js';
import { password as passwordSchema } from '../modules/auth/validation/auth.validation.js';
import type { LoanProductFields } from '../modules/loanProducts/types/loanProduct.types.js';
import type { RegisterInput } from '../modules/auth/service/auth.service.js';
import { createLogger } from '../utils/logger.js';

const DEMO_USERS: Omit<RegisterInput, 'password'>[] = [
  {
    email: 'borrower@demo.udyamflow.test',
    name: 'Demo Borrower',
    role: 'BORROWER',
    mobile: '9000000001',
    // Synthetic business. Estimated cash flow = 150000 - 105000 = ₹45,000 per month.
    borrowerProfile: {
      businessName: 'Demo Traders',
      businessType: 'PROPRIETORSHIP',
      yearsOperating: 3,
      monthlyRevenue: 150_000,
      monthlyBusinessExpenses: 105_000,
      existingMonthlyEmi: 5_000,
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
    },
  },
  {
    email: 'lender@demo.udyamflow.test',
    name: 'Demo Lender',
    role: 'LENDER',
    mobile: '9000000002',
    lenderProfile: { institutionName: 'Demo Finance' },
  },
  { email: 'admin@demo.udyamflow.test', name: 'Demo Admin', role: 'ADMIN' },
  { email: 'auditor@demo.udyamflow.test', name: 'Demo Auditor', role: 'AUDITOR' },
];

/** Synthetic demonstration products. Not real lending terms. */
export const DEMO_PRODUCTS: LoanProductFields[] = [
  {
    productId: 'EDU-LOAN',
    name: 'Education Loan',
    description: 'Demo product for tuition and course fees.',
    minimumAmount: 10_000,
    maximumAmount: 500_000,
    minimumTenureMonths: 6,
    maximumTenureMonths: 60,
    interestRate: 8.5,
    status: 'ACTIVE',
  },
  {
    productId: 'SMALL-BIZ',
    name: 'Small Business Loan',
    description: 'Demo product for working capital and equipment.',
    minimumAmount: 50_000,
    maximumAmount: 1_000_000,
    minimumTenureMonths: 12,
    maximumTenureMonths: 84,
    interestRate: 11,
    status: 'ACTIVE',
  },
  {
    productId: 'MICRO-ENT',
    name: 'Micro Enterprise Loan',
    description: 'Demo product for very small enterprises.',
    minimumAmount: 10_000,
    maximumAmount: 200_000,
    minimumTenureMonths: 6,
    maximumTenureMonths: 36,
    interestRate: 12.5,
    status: 'ACTIVE',
  },
  {
    productId: 'EMERGENCY',
    name: 'Personal Emergency Loan',
    description: 'Demo product for short-term emergency needs.',
    minimumAmount: 5_000,
    maximumAmount: 100_000,
    minimumTenureMonths: 3,
    maximumTenureMonths: 24,
    interestRate: 14,
    status: 'ACTIVE',
  },
];

async function main() {
  try {
    process.loadEnvFile?.();
  } catch {
    /* no .env file */
  }
  const config = loadConfig();
  if (config.NODE_ENV === 'production') throw new Error('Refusing to seed demo data in production');

  const parsed = passwordSchema.safeParse(process.env.SEED_DEMO_PASSWORD);
  if (!parsed.success) {
    throw new Error(
      'SEED_DEMO_PASSWORD is required (10-128 characters, at least one letter and one digit)',
    );
  }

  const logger = createLogger({ ...config, LOG_LEVEL: 'warn' });
  await connectDatabase(config.MONGODB_URI, logger);
  try {
    const repositories = createMongoRepositories();
    const { auth } = createContainer({ config, logger, repositories });
    for (const u of DEMO_USERS) {
      if (await repositories.users.findByEmail(u.email)) {
        console.log(`exists   ${u.role.padEnd(9)} ${u.email}`);
        continue;
      }
      await auth.registerUser({ ...u, password: parsed.data });
      console.log(`created  ${u.role.padEnd(9)} ${u.email}`);
    }
    for (const p of DEMO_PRODUCTS) {
      if (await repositories.loanProducts.findByProductId(p.productId)) {
        console.log(`exists   PRODUCT   ${p.productId}`);
        continue;
      }
      await repositories.loanProducts.create(p);
      console.log(`created  PRODUCT   ${p.productId}`);
    }
  } finally {
    await disconnectDatabase();
  }
}

if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  main().catch((err) => {
    console.error(err instanceof ConfigError || err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
