import type { Request, Response } from 'express';
import type { AiService } from '../ai/ai.service';
import type { AiJobService } from '../services/ai-job.service';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly aiJobService: AiJobService,
  ) {}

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

  createJob = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const job = await this.aiJobService.createJob(
      {
        userProfileId: req.auth.userProfileId,
        roles: req.auth.roles,
      },
      req.body,
    );

    res.status(202).json({
      message: 'Análisis IA iniciado.',
      data: job,
    });
  });

  getJob = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const job = this.aiJobService.getJob(
      {
        userProfileId: req.auth.userProfileId,
        roles: req.auth.roles,
      },
      req.params.jobId as string,
    );

    res.status(200).json({ data: job });
  });
}