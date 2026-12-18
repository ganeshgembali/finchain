import type { CookieOptions, RequestHandler, Response } from 'express';
import type { Config } from '../../../config/env.js';
import { sendSuccess } from '../../../shared/response.js';
import type { AuthService } from '../service/auth.service.js';
import type { AuthSession } from '../types/auth.types.js';
import type { RegisterBody } from '../validation/auth.validation.js';
import type { BorrowerProfileInput } from '../../borrowers/types/borrower.types.js';

export const REFRESH_COOKIE = 'udyamflow_refresh';

export function createAuthController(
  service: AuthService,
  config: Pick<Config, 'NODE_ENV' | 'API_PREFIX' | 'REFRESH_COOKIE_SAMESITE'>,
) {
  const cookieOptions = (): CookieOptions => ({
    httpOnly: true,
    // SameSite=None is only accepted by browsers together with Secure.
    secure: config.NODE_ENV === 'production' || config.REFRESH_COOKIE_SAMESITE === 'none',
    sameSite: config.REFRESH_COOKIE_SAMESITE,
    path: `${config.API_PREFIX}/auth`,
  });

  const setRefreshCookie = (res: Response, session: AuthSession) => {
    res.cookie(REFRESH_COOKIE, session.tokens.refreshToken, {
      ...cookieOptions(),
      expires: session.tokens.refreshExpiresAt,
    });
  };

  /** The refresh token is delivered only as an HttpOnly cookie, never in the body. */
  const sessionBody = (s: AuthSession) => ({
    accessToken: s.tokens.accessToken,
    expiresIn: s.tokens.expiresIn,
    user: s.user,
  });

  const withNoStore = (res: Response) => res.setHeader('Cache-Control', 'no-store');

  const register: RequestHandler = async (req, res) => {
    const { role, institutionName, email, password, name, mobile, dateOfBirth, consents, ...business } =
      req.body as RegisterBody & { institutionName?: string };
    const session = await service.registerUser({
      email,
      password,
      name,
      role,
      mobile,
      dateOfBirth,
      consents,
      ...(role === 'BORROWER' ? { borrowerProfile: business as BorrowerProfileInput } : {}),
      ...(role === 'LENDER' && institutionName ? { lenderProfile: { institutionName } } : {}),
    });
    setRefreshCookie(res, session);
    withNoStore(res);
    sendSuccess(res, { ...sessionBody(session), profile: session.profile }, 201, 'Registration successful');
  };

  const login: RequestHandler = async (req, res) => {
    const session = await service.login(req.body);
    setRefreshCookie(res, session);
    withNoStore(res);
    sendSuccess(res, sessionBody(session), 200, 'Login successful');
  };

  const refresh: RequestHandler = async (req, res) => {
    try {
      const session = await service.refresh(req.cookies?.[REFRESH_COOKIE]);
      setRefreshCookie(res, session);
      withNoStore(res);
      sendSuccess(res, sessionBody(session), 200, 'Token refreshed');
    } catch (err) {
      res.clearCookie(REFRESH_COOKIE, cookieOptions());
      throw err;
    }
  };

  const logout: RequestHandler = async (req, res) => {
    await service.logout(req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    sendSuccess(res, null, 200, 'Logged out');
  };

  const me: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getCurrentUser(req.auth!.userId));
  };

  const changePassword: RequestHandler = async (req, res) => {
    await service.changePassword(req.auth!.userId, req.body);
    res.clearCookie(REFRESH_COOKIE, cookieOptions());
    sendSuccess(res, null, 200, 'Password changed. Please log in again.');
  };

  return { register, login, refresh, logout, me, changePassword };
}
