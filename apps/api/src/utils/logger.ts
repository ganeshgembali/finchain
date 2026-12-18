import pino, { type Logger } from 'pino';
import type { Config } from '../config/env.js';

export function createLogger(config: Pick<Config, 'NODE_ENV' | 'LOG_LEVEL'>): Logger {
  return pino({
    level: config.LOG_LEVEL,
    base: { service: 'udyamflow-api' },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        '*.password',
        '*.token',
        '*.refreshToken',
        '*.MONGODB_URI',
        '*.JWT_ACCESS_SECRET',
        '*.JWT_REFRESH_SECRET',
      ],
      censor: '[REDACTED]',
    },
    ...(config.NODE_ENV === 'development'
      ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
      : {}),
  });
}
