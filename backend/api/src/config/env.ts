import { z } from 'zod';
import { parseDurationSeconds } from '../shared/duration.js';

/** Empty strings in .env files (e.g. `IPFS_API_URL=`) are treated as unset. */
const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

const mongoUri = z
  .string({ error: 'MONGODB_URI is required' })
  .min(1, 'MONGODB_URI is required')
  .refine((v) => /^mongodb(\+srv)?:\/\//.test(v), 'must start with mongodb:// or mongodb+srv://');

/** Duration such as "15m" or "7d"; the parsed config value is in seconds. */
const duration = (def: string, minSeconds: number, maxSeconds: number) =>
  z
    .string()
    .default(def)
    .refine((v) => {
      const s = parseDurationSeconds(v);
      return s >= minSeconds && s <= maxSeconds;
    }, 'must be a duration like 15m, 12h or 7d within the allowed range')
    .transform(parseDurationSeconds);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    API_PREFIX: z
      .string()
      .regex(/^\/[a-zA-Z0-9/_-]*[a-zA-Z0-9_-]$/, 'must start with "/" and not end with "/"')
      .default('/api/v1'),
    MONGODB_URI: mongoUri,
    JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string().min(32, 'must be at least 32 characters'),
    ACCESS_TOKEN_TTL: duration('15m', 60, 86_400),
    REFRESH_TOKEN_TTL: duration('7d', 3600, 90 * 86_400),
    REFRESH_COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
    ML_SERVICE_TOKEN: z.preprocess(emptyToUndefined, z.string().min(16, 'must be at least 16 characters').optional()),
    ML_TIMEOUT_MS: z.coerce.number().int().min(200).max(30_000).default(5000),
    // HACKATHON_DEMO_POLICY for the recommended loan amount (not a banking or regulatory rule).
    RECOMMENDATION_MAX_INSTALLMENT_RATIO: z.coerce.number().gt(0).max(1).default(0.5),
    RECOMMENDATION_MEDIUM_RISK_FACTOR: z.coerce.number().gt(0).max(1).default(0.75),
    // Optional absolute ceiling for any approved amount (whole INR). Empty means none.
    LENDER_MAX_APPROVAL_AMOUNT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    IDENTITY_SIGNING_KEY: z
      .string({ error: 'IDENTITY_SIGNING_KEY is required' })
      .refine(
        (v) => /^[A-Za-z0-9+/]+={0,2}$/.test(v) && Buffer.from(v, 'base64').length === 32,
        'must be a base64-encoded 32-byte Ed25519 seed',
      ),
    IDENTITY_KEY_ID: z
      .string()
      .regex(/^[a-zA-Z0-9._-]{3,64}$/)
      .default('udyamflow-identity-key-v1'),
    IDENTITY_ISSUER: z.string().min(3).max(120).default('UDYAMFLOW Demo Identity Issuer'),
    IDENTITY_CREDENTIAL_TTL: duration('365d', 3600, 5 * 365 * 86_400),
    FRONTEND_ORIGIN: z.string().default('http://localhost:3000'),
    ML_SERVICE_URL: z.preprocess(emptyToUndefined, z.url().default('http://localhost:8001')),
    IPFS_API_URL: optionalUrl,
    IPFS_GATEWAY_URL: optionalUrl,
    // Blockchain audit trail (LoanAuditRegistry). Off by default: the API then never calls an RPC.
    BLOCKCHAIN_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
    BLOCKCHAIN_RPC_URL: optionalUrl,
    BLOCKCHAIN_CHAIN_ID: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    BLOCKCHAIN_CONTRACT_ADDRESS: z.preprocess(
      emptyToUndefined,
      z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'must be a 0x-prefixed 40-hex-character address').optional(),
    ),
    // Never logged or echoed (validation messages name the variable only).
    BLOCKCHAIN_RELAYER_PRIVATE_KEY: z.preprocess(
      emptyToUndefined,
      z.string().regex(/^0x[a-fA-F0-9]{64}$/, 'must be a 0x-prefixed 32-byte hex private key').optional(),
    ),
    BLOCKCHAIN_OWNER_ADDRESS: z.preprocess(
      emptyToUndefined,
      z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'must be a 0x-prefixed 40-hex-character address').optional(),
    ),
    BLOCKCHAIN_CONFIRMATIONS: z.coerce.number().int().min(1).max(64).default(1),
    BLOCKCHAIN_TX_TIMEOUT_MS: z.coerce.number().int().min(1000).max(600_000).default(60_000),
    CONTRACT_ADDRESS: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .regex(/^0x[a-fA-F0-9]{40}$/, 'must be a 0x-prefixed 40-hex-character address')
        .optional(),
    ),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
    TRUST_PROXY: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),
  })
  .refine((e) => e.JWT_ACCESS_SECRET !== e.JWT_REFRESH_SECRET, {
    path: ['JWT_REFRESH_SECRET'],
    message: 'must differ from JWT_ACCESS_SECRET',
  })
  .superRefine((e, ctx) => {
    if (!e.BLOCKCHAIN_ENABLED) return;
    for (const key of [
      'BLOCKCHAIN_RPC_URL',
      'BLOCKCHAIN_CHAIN_ID',
      'BLOCKCHAIN_CONTRACT_ADDRESS',
      'BLOCKCHAIN_RELAYER_PRIVATE_KEY',
    ] as const) {
      if (e[key] === undefined) ctx.addIssue({ code: 'custom', path: [key], message: 'is required when BLOCKCHAIN_ENABLED=true' });
    }
  });

export type Config = Omit<z.infer<typeof envSchema>, 'FRONTEND_ORIGIN' | 'LOG_LEVEL'> & {
  CORS_ORIGINS: string[];
  LOG_LEVEL: string;
};

export class ConfigError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'ConfigError';
  }
}

/**
 * Validates environment variables. Error messages list variable names and
 * reasons only, never the supplied values, so secrets cannot leak into logs.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new ConfigError(
      parsed.error.issues.map((i) => `${i.path.join('.') || 'env'}: ${i.message}`),
    );
  }
  const { FRONTEND_ORIGIN, LOG_LEVEL, ...rest } = parsed.data;

  const origins = FRONTEND_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const originIssues = origins
    .filter((o) => !URL.canParse(o) || o === '*')
    .map((o) => `FRONTEND_ORIGIN: "${o}" is not a valid origin`);
  if (origins.length === 0) originIssues.push('FRONTEND_ORIGIN: at least one origin is required');
  if (originIssues.length) throw new ConfigError(originIssues);

  return {
    ...rest,
    CORS_ORIGINS: origins.map((o) => new URL(o).origin),
    LOG_LEVEL: LOG_LEVEL ?? (rest.NODE_ENV === 'test' ? 'silent' : 'info'),
  };
}
