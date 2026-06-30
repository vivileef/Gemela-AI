import type { Request, Response } from 'express';
import type { AiService } from '../ai/ai.service';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export class ReportsController {
  constructor(private readonly aiService: AiService) {}

  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const reports = await this.aiService.listReports(req.auth.supabaseUserId);

    res.status(200).json({
      data: reports,
    });
  });

  detail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const reportId = Array.isArray(req.params.reportId) ? req.params.reportId[0] : req.params.reportId;
    const report = await this.aiService.getReportById(req.auth.supabaseUserId, reportId);

    if (!report) {
      throw new HttpError(404, 'Reporte no encontrado.');
    }

    res.status(200).json({
      data: report,
    });
  });
}