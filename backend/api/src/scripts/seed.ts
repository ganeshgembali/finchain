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
import type { Role } from '../modules/users/types/user.types.js';
import { createLogger } from '../utils/logger.js';

const DEMO_USERS: { email: string; name: string; role: Role }[] = [
  { email: 'borrower@demo.udyamflow.test', name: 'Demo Borrower', role: 'BORROWER' },
  { email: 'lender@demo.udyamflow.test', name: 'Demo Lender', role: 'LENDER' },
  { email: 'admin@demo.udyamflow.test', name: 'Demo Admin', role: 'ADMIN' },
  { email: 'auditor@demo.udyamflow.test', name: 'Demo Auditor', role: 'AUDITOR' },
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
  } finally {
    await disconnectDatabase();
  }
}

main().catch((err) => {
  console.error(err instanceof ConfigError || err instanceof Error ? err.message : err);
  process.exit(1);
});
