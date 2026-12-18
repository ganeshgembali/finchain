import type { RequestHandler } from 'express';
import { sendSuccess } from '../../../shared/response.js';
import type { BorrowerService } from '../service/borrower.service.js';
import type { BorrowerDashboardService } from '../service/borrowerDashboard.service.js';

export function createBorrowerController(service: BorrowerService, dashboard: BorrowerDashboardService) {
  const getProfile: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getProfile(req.auth!.userId));
  };
  const putProfile: RequestHandler = async (req, res) => {
    const { profile, created } = await service.saveProfile(req.auth!.userId, req.body);
    sendSuccess(res, profile, created ? 201 : 200, created ? 'Profile created' : 'Profile updated');
  };
  const getDashboard: RequestHandler = async (req, res) => {
    sendSuccess(res, await dashboard.get(req.auth!.userId));
  };
  return { getProfile, putProfile, getDashboard };
}
