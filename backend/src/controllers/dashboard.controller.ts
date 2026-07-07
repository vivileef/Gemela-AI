import type { Request, Response } from 'express';
import type { DashboardService } from '../services/dashboard.service';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

function getDashboardContext(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
  }

  return {
    userProfileId: req.auth.userProfileId,
    roles: req.auth.roles,
  };
}

export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  clinicalSummary = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const summary = await this.dashboardService.getClinicalSummary(getDashboardContext(req));
    res.status(200).json({ data: summary });
  });
}
