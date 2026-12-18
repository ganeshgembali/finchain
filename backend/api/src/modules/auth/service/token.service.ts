import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Config } from '../../../config/env.js';
import { sha256Hex } from '../../../shared/crypto.js';
import { AppError } from '../../../shared/errors.js';
import type { Role } from '../../users/types/user.types.js';

const ISSUER = 'udyamflow-api';
const AUDIENCE = 'udyamflow-clients';
const ALGORITHM = 'HS256' as const;

export interface AccessClaims {
  userId: string;
  issuedAt: number;
}

export interface RefreshClaims {
  userId: string;
  jti: string;
  familyId: string;
}

type TokenConfig = Pick<
  Config,
  'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET' | 'ACCESS_TOKEN_TTL' | 'REFRESH_TOKEN_TTL'
>;

export function createTokenService(config: TokenConfig) {
  const verifyOptions = { algorithms: [ALGORITHM], issuer: ISSUER, audience: AUDIENCE };

  return {
    signAccessToken(user: { id: string; role: Role }): { token: string; expiresIn: number } {
      const token = jwt.sign({ typ: 'access', role: user.role }, config.JWT_ACCESS_SECRET, {
        algorithm: ALGORITHM,
        issuer: ISSUER,
        audience: AUDIENCE,
        subject: user.id,
        expiresIn: config.ACCESS_TOKEN_TTL,
      });
      return { token, expiresIn: config.ACCESS_TOKEN_TTL };
    },

    /** The role claim is informational only; authorization always uses the database role. */
    verifyAccessToken(token: string): AccessClaims {
      try {
        const p = jwt.verify(token, config.JWT_ACCESS_SECRET, verifyOptions) as jwt.JwtPayload;
        if (p.typ !== 'access' || typeof p.sub !== 'string' || typeof p.iat !== 'number') {
          throw new Error('bad claims');
        }
        return { userId: p.sub, issuedAt: p.iat };
      } catch {
        throw AppError.unauthorized('Invalid or expired access token');
      }
    },

    signRefreshToken(input: { userId: string; familyId: string }) {
      const jti = randomUUID();
      const token = jwt.sign({ typ: 'refresh', fam: input.familyId }, config.JWT_REFRESH_SECRET, {
        algorithm: ALGORITHM,
        issuer: ISSUER,
        audience: AUDIENCE,
        subject: input.userId,
        jwtid: jti,
        expiresIn: config.REFRESH_TOKEN_TTL,
      });
      const { exp } = jwt.decode(token) as jwt.JwtPayload;
      return {
        token,
        jti,
        tokenHash: sha256Hex(token),
        expiresAt: new Date((exp as number) * 1000),
      };
    },

    verifyRefreshToken(token: string): RefreshClaims {
      try {
        const p = jwt.verify(token, config.JWT_REFRESH_SECRET, verifyOptions) as jwt.JwtPayload;
        if (
          p.typ !== 'refresh' ||
          typeof p.sub !== 'string' ||
          typeof p.jti !== 'string' ||
          typeof p.fam !== 'string'
        ) {
          throw new Error('bad claims');
        }
        return { userId: p.sub, jti: p.jti, familyId: p.fam };
      } catch {
        throw AppError.unauthorized('Invalid or expired refresh token');
      }
    },

    hashToken: sha256Hex,
  };
}

export type TokenService = ReturnType<typeof createTokenService>;
