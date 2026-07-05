import type { Request, Response } from 'express';
import type { AiService } from '../ai/ai.service';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export class AiController {
  constructor(private readonly aiService: AiService) {}

  analyze = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const report = await this.aiService.analyzeAndStore({
      userProfileId: req.auth.userProfileId,
      roles: req.auth.roles,
      patientId: req.body.patientId,
      patient: req.body.patient,
    });

    res.status(201).json({
      message: 'Análisis generado correctamente.',
      data: report,
    });
  });

  regenerate = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const report = await this.aiService.regenerateAndStore({
      userProfileId: req.auth.userProfileId,
      roles: req.auth.roles,
      patientId: req.body.patientId,
      patient: req.body.patient,
    });

    res.status(200).json({
      message: 'Reporte regenerado correctamente.',
      data: report,
    });
  });
}