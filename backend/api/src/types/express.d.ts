import type { AuthContext } from '../modules/auth/types/auth.types.js';

declare global {
  namespace Express {
    interface Request {
      id: string;
      /** Set by the authenticate middleware. */
      auth?: AuthContext;
    }
  }
}

export {};
