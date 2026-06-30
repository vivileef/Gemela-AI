import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/async-handler';

export class HealthController {
  status = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({
      status: 'ok',
      service: 'gemela-ai-backend',
      timestamp: new Date().toISOString(),
    });
  });
}