import type { RequestHandler } from 'express';
import { sendError, sendSuccess } from '../../../shared/response.js';
import type { HealthService } from '../service/health.service.js';

export function createHealthController(service: HealthService) {
  const liveness: RequestHandler = (_req, res) => {
    sendSuccess(res, service.liveness());
  };

  const readiness: RequestHandler = async (_req, res) => {
    const { ready, body } = await service.readiness();
    if (ready) return void sendSuccess(res, body);
    sendError(res, 503, 'NOT_READY', 'Service is not ready', body);
  };

  return { liveness, readiness };
}
