"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  AuthApiError,
  loginRequest,
  logoutRequest,
  meRequest,
  refreshRequest,
  registerRequest,
  buildRegistrationPayload,
  type AuthSession,
  type AuthUser,
  type RegistrationInput,
} from "../../lib/auth/client";
import {
  DEMO_AUTH_ENABLED,
  authenticateDemoUser,
  createDemoRegistration,
  readDemoSession,
  saveDemoSession,
  clearDemoSession,
  isDemoAccessToken,
} from "../../lib/auth/demo-auth";

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  isDemoSession: boolean;
  sessionRestoreError: string | null;
  retrySessionRestore: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthSession>;
  register: (input: RegistrationInput) => Promise<AuthSession>;
  logout: () => Promise<void>;
  authorizedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isRejectedRefresh(error: unknown) {
  if (!(error instanceof AuthApiError)) return false;
  if (error.status === 401 || error.status === 403) return true;
  return error.status === 400 && /REFRESH|TOKEN|SESSION/i.test(error.code ?? "");
}

function errorMessage(error: unknown) {
  if (error instanceof AuthApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The authentication service could not restore your session.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [sessionRestoreError, setSessionRestoreError] = useState<string | null>(null);
  const operationVersion = useRef(0);
  const refreshInFlight = useRef<Promise<AuthSession> | null>(null);

  const applySession = useCallback((session: AuthSession) => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    setIsDemoSession(false);
    setSessionRestoreError(null);
    clearDemoSession();
  }, []);

  const applyDemoSession = useCallback((session: AuthSession) => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    setIsDemoSession(true);
    setSessionRestoreError(null);
    saveDemoSession(session.user);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setIsDemoSession(false);
    clearDemoSession();
  }, []);

  const refreshCurrentSession = useCallback(async () => {
    if (!refreshInFlight.current) {
      refreshInFlight.current = (async () => {
        const refreshed = await refreshRequest();
        // /auth/me is the canonical source for the current account and role.
        // Refresh responses are allowed to rotate only the access token.
        const verifiedUser = await meRequest(refreshed.accessToken);
        return { ...refreshed, user: verifiedUser };
      })().finally(() => {
        refreshInFlight.current = null;
      });
    }

    return refreshInFlight.current;
  }, []);

  const restoreSession = useCallback(async () => {
    if (DEMO_AUTH_ENABLED) {
      const demoUser = readDemoSession();
      if (demoUser) {
        applyDemoSession({
          accessToken: `demo-only-${demoUser.id}`,
          expiresIn: 60 * 60 * 8,
          user: demoUser,
        });
      } else {
        clearSession();
      }
      return;
    }

    const versionAtStart = operationVersion.current;
    try {
      const session = await refreshCurrentSession();
      if (operationVersion.current === versionAtStart) applySession(session);
    } catch (error) {
      if (operationVersion.current !== versionAtStart) return;
      if (isRejectedRefresh(error)) {
        clearSession();
        setSessionRestoreError(null);
      } else {
        // A transient network/5xx failure is not proof that the refresh cookie
        // is invalid. Keep the user on a retry screen instead of redirecting
        // them to login and making the session appear to have been lost.
        setSessionRestoreError(errorMessage(error));
      }
    }
  }, [applyDemoSession, applySession, clearSession, refreshCurrentSession]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    void restoreSession().finally(() => {
      if (active) setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [restoreSession]);

  const retrySessionRestore = useCallback(async () => {
    operationVersion.current += 1;
    setIsLoading(true);
    setSessionRestoreError(null);
    try {
      await restoreSession();
    } finally {
      setIsLoading(false);
    }
  }, [restoreSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      operationVersion.current += 1;
      setSessionRestoreError(null);
      if (DEMO_AUTH_ENABLED) {
        const session = authenticateDemoUser(email, password);
        if (!session) {
          throw new Error("Invalid demo email or password. Choose one of the demo accounts shown on this page.");
        }
        applyDemoSession(session);
        return session;
      }

      const session = await loginRequest(email, password);
      applySession(session);
      return session;
    },
    [applyDemoSession, applySession],
  );

  const register = useCallback(
    async (input: RegistrationInput) => {
      operationVersion.current += 1;
      setSessionRestoreError(null);
      if (DEMO_AUTH_ENABLED) {
        console.info("[UdyamFlow DEMO] Contract-shaped registration payload (local demo auth):", buildRegistrationPayload(input));
        const session = createDemoRegistration(input);
        applyDemoSession(session);
        return session;
      }

      try {
        const session = await registerRequest(input);
        applySession(session);
        return session;
      } catch (error) {
        // Do not silently turn backend validation or authentication errors
        // into a local demo login.
        if (error instanceof TypeError) {
          console.warn("[UdyamFlow DEMO] Backend unavailable. Contract-shaped registration request payload:", buildRegistrationPayload(input));
          const session = createDemoRegistration(input);
          applyDemoSession(session);
          return session;
        }
        throw error;
      }
    },
    [applyDemoSession, applySession],
  );

  const logout = useCallback(async () => {
    operationVersion.current += 1;
    try {
      if (!isDemoSession) await logoutRequest();
    } finally {
      clearSession();
    }
  }, [clearSession, isDemoSession]);

  const authorizedFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      if (!accessToken) {
        throw new Error("You need to sign in before making this request.");
      }
      if (isDemoSession || isDemoAccessToken(accessToken)) {
        throw new Error("Backend API requests are disabled during demo authentication. Switch NEXT_PUBLIC_ENABLE_DEMO_AUTH off when the backend is ready.");
      }

      const send = (token: string) => {
        const headers = new Headers(init.headers);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(input, {
          ...init,
          headers,
          cache: init.cache ?? "no-store",
        });
      };

      const originalToken = accessToken;
      let response = await send(originalToken);
      if (response.status !== 401) return response;

      try {
        const refreshed = await refreshCurrentSession();
        applySession(refreshed);
        response = await send(refreshed.accessToken);
        if (response.status === 401) {
          operationVersion.current += 1;
          clearSession();
        }
        return response;
      } catch (error) {
        if (isRejectedRefresh(error)) {
          operationVersion.current += 1;
          clearSession();
        }
        // Network failures and server errors must not be misreported as a
        // logout. The current in-memory session remains available for retry.
        throw error;
      }
    },
    [accessToken, applySession, clearSession, isDemoSession, refreshCurrentSession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        isDemoSession,
        sessionRestoreError,
        retrySessionRestore,
        login,
        register,
        logout,
        authorizedFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
