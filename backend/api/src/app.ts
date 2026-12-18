import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Logger } from 'pino';
import swaggerUi from 'swagger-ui-express';
import type { Config } from './config/env.js';
import { createContainer, type Repositories } from './container.js';
import type { BlockchainGateway } from './integrations/blockchain/blockchain.types.js';
import type { MlClient } from './integrations/ml/ml.types.js';
import type { PasswordHasher } from './modules/auth/service/password.service.js';
import { loadOpenApiDocument } from './config/openapi.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { requestId } from './middleware/requestId.js';
import { createApiRouter } from './modules/index.js';
import { sendSuccess } from './shared/response.js';

export interface AppDeps {
  config: Config;
  logger: Logger;
  pingDatabase: () => Promise<boolean>;
  isShuttingDown?: () => boolean;
  repositories: Repositories;
  /** Override the password hasher (tests only). */
  hasher?: PasswordHasher;
  /** Override the ML client (tests only). */
  mlClient?: MlClient;
  /** Contract client (server.ts passes the one it checked at startup; tests pass a fake). */
  blockchainGateway?: BlockchainGateway;
}

export function createApp({
  config,
  logger,
  pingDatabase,
  isShuttingDown,
  repositories,
  hasher,
  mlClient,
  blockchainGateway,
}: AppDeps): Express {
  const app = express();
  const prefix = config.API_PREFIX;

  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).id,
      autoLogging: { ignore: (req) => req.url === `${prefix}/health` },
    }),
  );

  // Swagger UI needs inline scripts/styles, so it gets its own relaxed CSP.
  const spec = loadOpenApiDocument();
  app.use(
    `${prefix}/docs`,
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
        },
      },
    }),
    swaggerUi.serve,
    swaggerUi.setup(spec, { customSiteTitle: 'UDYAMFLOW API Docs' }),
  );

  app.use(helmet());
  app.use(
    cors({
      origin: config.CORS_ORIGINS,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  );
  app.use(createRateLimiter(config));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  const container = createContainer({
    config,
    logger,
    repositories,
    ...(hasher ? { hasher } : {}),
    ...(mlClient ? { mlClient } : {}),
    ...(blockchainGateway ? { blockchainGateway } : {}),
  });

  app.get(`${prefix}/openapi.json`, (_req, res) => void res.json(spec));
  app.get('/', (_req, res) =>
    sendSuccess(res, { name: 'UDYAMFLOW API', docs: `${prefix}/docs`, health: `${prefix}/health` }),
  );

  app.use(
    prefix,
    createApiRouter(container, {
      pingDatabase,
      isShuttingDown: isShuttingDown ?? (() => false),
    }),
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger, config.NODE_ENV === 'production'));
  return app;
}
