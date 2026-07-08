import { Router } from 'express';
import { AiController } from '../controllers/ai.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { aiAnalyzeSchema } from '../dto/ai.dto';
import { createAiJobSchema } from '../dto/ai-job.dto';
import { aiService, aiJobService } from '../container';

const aiController = new AiController(aiService, aiJobService);

export const aiRouter = Router();

aiRouter.post(
  '/analyze',
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico'),
  validateBody(aiAnalyzeSchema),
  aiController.analyze,
);

aiRouter.post(
  '/regenerate',
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico'),
  validateBody(aiAnalyzeSchema),
  aiController.regenerate,
);

aiRouter.post(
  '/jobs',
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico'),
  validateBody(createAiJobSchema),
  aiController.createJob,
);

aiRouter.get(
  '/jobs/:jobId',
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico'),
  aiController.getJob,
);