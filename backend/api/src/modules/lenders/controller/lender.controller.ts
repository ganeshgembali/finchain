import type { RequestHandler } from 'express';
import { sendPaginated, sendSuccess } from '../../../shared/response.js';
import type { LenderService } from '../service/lender.service.js';

export function createLenderController(service: LenderService) {
  const applications: RequestHandler = async (req, res) => {
    const { items, meta } = await service.applications(req.auth!.userId, res.locals.validated.query);
    sendPaginated(res, items, meta);
  };
  const dashboard: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.dashboard(req.auth!.userId));
  };
  return { applications, dashboard };
}
