import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';

/**
 * Safety rules for integration tests:
 *  - They only run when MONGODB_TEST_URI is set. MONGODB_URI is never read.
 *  - Whatever database the URI names is ignored: a unique throwaway database
 *    (`udyamflow_it_<random>`) is used and dropped afterwards, so no existing data is touched.
 */
export const TEST_URI = process.env.MONGODB_TEST_URI;
export const hasTestDatabase = Boolean(TEST_URI);

const PREFIX = 'udyamflow_it_';
let dbName: string | null = null;

export async function connectTestDatabase(): Promise<void> {
  if (!TEST_URI) throw new Error('MONGODB_TEST_URI is not set');
  dbName = `${PREFIX}${randomBytes(6).toString('hex')}`;
  await mongoose.connect(TEST_URI, { dbName, serverSelectionTimeoutMS: 10_000 });
  if (mongoose.connection.name !== dbName) throw new Error('Refusing to continue: unexpected database name');
}

export async function disconnectTestDatabase(): Promise<void> {
  if (dbName && mongoose.connection.name === dbName && dbName.startsWith(PREFIX)) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
  dbName = null;
}

/**
 * Builds every index declared by the schemas and fails loudly if one cannot be created.
 *
 * MONGODB_TEST_COMPAT=ferretdb is for local runs against FerretDB, which does not implement
 * TTL indexes (`expireAfterSeconds`). Only that single error is tolerated, with a warning.
 * Do not set it when testing against real MongoDB.
 */
export async function buildAllIndexes(): Promise<void> {
  const tolerateTtl = process.env.MONGODB_TEST_COMPAT === 'ferretdb';
  for (const model of Object.values(mongoose.models)) {
    try {
      await model.init();
    } catch (err) {
      if (tolerateTtl && String((err as Error).message).includes('expireAfterSeconds')) {
        console.warn(`[compat] ${model.modelName}: TTL index unsupported by this server, skipped`);
        continue;
      }
      throw err;
    }
  }
}
