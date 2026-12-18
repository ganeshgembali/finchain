export interface HealthDeps {
  pingDatabase: () => Promise<boolean>;
  isShuttingDown: () => boolean;
}

export type CheckStatus = 'up' | 'down';

export function createHealthService(deps: HealthDeps, startedAt = Date.now()) {
  return {
    liveness() {
      return {
        status: 'ok' as const,
        uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
        timestamp: new Date().toISOString(),
      };
    },

    async readiness() {
      const shuttingDown = deps.isShuttingDown();
      const database: CheckStatus = (await deps.pingDatabase()) ? 'up' : 'down';
      const ready = !shuttingDown && database === 'up';
      return {
        ready,
        body: {
          status: ready ? ('ready' as const) : ('not_ready' as const),
          checks: { database, application: shuttingDown ? ('down' as const) : ('up' as const) },
          timestamp: new Date().toISOString(),
        },
      };
    },
  };
}

export type HealthService = ReturnType<typeof createHealthService>;
