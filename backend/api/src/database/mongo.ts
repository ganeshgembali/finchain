import mongoose from 'mongoose';
import type { Logger } from 'pino';

mongoose.set('strictQuery', true);

export async function connectDatabase(uri: string, logger: Logger): Promise<void> {
  mongoose.connection.on('error', (err) => logger.error({ err }, 'MongoDB connection error'));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  } catch (err) {
    // Driver errors can echo the connection string; log only name and code.
    const e = err as { name?: string; code?: string | number };
    logger.error({ errorName: e.name, code: e.code }, 'Failed to connect to MongoDB');
    throw new Error('MongoDB connection failed. Check MONGODB_URI, credentials and network access.');
  }
  logger.info({ db: mongoose.connection.name }, 'MongoDB connected');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

/** Returns true when the database responds to a ping. Never throws. */
export async function pingDatabase(timeoutMs = 2000): Promise<boolean> {
  const { readyState, db } = mongoose.connection;
  if (readyState !== 1 || !db) return false;
  try {
    await Promise.race([
      db.admin().ping(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), timeoutMs).unref()),
    ]);
    return true;
  } catch {
    return false;
  }
}
