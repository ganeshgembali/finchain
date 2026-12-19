import type { Server } from 'node:http';
import { createApp } from './app.js';
import { createBlockchainGateway, createMongoRepositories } from './container.js';
import { ConfigError, loadConfig, type Config } from './config/env.js';
import { connectDatabase, disconnectDatabase, pingDatabase } from './database/mongo.js';
import { createLogger } from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main(): Promise<void> {
  let config: Config;
  try {
    process.loadEnvFile?.();
  } catch {
    // No .env file; rely on the real environment.
  }
  try {
    config = loadConfig();
  } catch (err) {
    if (err instanceof ConfigError) {
      console.error(err.message);
      process.exit(1);
    }
    throw err;
  }

  const logger = createLogger(config);
  let shuttingDown = false;

  // Enabled blockchain must be reachable and correctly configured, or the API does not start.
  // After startup, blockchain failures are recorded per loan and never stop the process.
  const blockchainGateway = createBlockchainGateway(config, logger);
  if (blockchainGateway) {
    try {
      await blockchainGateway.checkReadiness(config.BLOCKCHAIN_OWNER_ADDRESS);
    } catch (err) {
      console.error(`Blockchain startup check failed: ${err instanceof Error ? err.message : String(err)}`);
      console.error('Fix the BLOCKCHAIN_* settings (see backend/blockchain/README.md) or set BLOCKCHAIN_ENABLED=false.');
      process.exit(1);
    }
  } else {
    logger.info('Blockchain integration disabled (BLOCKCHAIN_ENABLED=false)');
  }

  await connectDatabase(config.MONGODB_URI, logger);

  const app = createApp({
    config,
    logger,
    pingDatabase,
    isShuttingDown: () => shuttingDown,
    repositories: createMongoRepositories(),
    ...(blockchainGateway ? { blockchainGateway } : {}),
  });
  const server: Server = app.listen(config.PORT, () => {
    logger.info(
      { port: config.PORT, env: config.NODE_ENV },
      `API listening on http://localhost:${config.PORT}${config.API_PREFIX}`,
    );
    logger.info(`Swagger UI: http://localhost:${config.PORT}${config.API_PREFIX}/docs`);
  });

  const shutdown = (signal: string, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down');
    const timer = setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    timer.unref();

    server.close(async (err) => {
      try {
        await disconnectDatabase();
      } catch (e) {
        logger.error({ err: e }, 'Error closing MongoDB');
        exitCode = 1;
      }
      if (err) exitCode = 1;
      logger.info('Shutdown complete');
      process.exit(exitCode);
    });
    server.closeIdleConnections();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
    shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    shutdown('uncaughtException', 1);
  });
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Fatal startup error');
  process.exit(1);
});
