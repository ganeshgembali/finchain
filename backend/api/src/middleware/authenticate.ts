import type { RequestHandler } from 'express';
import type { TokenService } from '../modules/auth/service/token.service.js';
import type { Role, UserRepository } from '../modules/users/types/user.types.js';
import { AppError } from '../shared/errors.js';

/**
 * Verifies the Bearer access token and loads the user. The role and account status
 * always come from the database, never from the token or the client.
 */
export const createAuthenticate =
  (tokens: TokenService, users: UserRepository): RequestHandler =>
  async (req, _res, next) => {
    const header = req.header('authorization');
    const match = header ? /^Bearer (\S+)$/i.exec(header) : null;
    if (!match) return next(AppError.unauthorized());

    const claims = tokens.verifyAccessToken(match[1] as string);
    const user = await users.findById(claims.userId);
    if (!user) return next(AppError.unauthorized('Invalid or expired access token'));
    if (user.status !== 'ACTIVE') {
      return next(new AppError(403, 'ACCOUNT_DISABLED', 'This account is disabled'));
    }
    // Password change invalidates access tokens issued before it.
    if (claims.issuedAt < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
      return next(AppError.unauthorized('Invalid or expired access token'));
    }
    req.auth = { userId: user.id, role: user.role };
    next();
  };

export const authorize =
  (...allowed: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.auth) return next(AppError.unauthorized());
    if (!allowed.includes(req.auth.role)) return next(AppError.forbidden('Insufficient permissions'));
    next();
  };

/** Throws unless the caller owns the resource or holds one of the privileged roles. */
export function assertOwnerOrRole(
  auth: { userId: string; role: Role },
  ownerId: string,
  privileged: Role[] = [],
): void {
  if (auth.userId === ownerId || privileged.includes(auth.role)) return;
  throw AppError.forbidden('You do not have access to this resource');
}
