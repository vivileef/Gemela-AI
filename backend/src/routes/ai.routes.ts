import { Router } from 'express';
import { AiController } from '../controllers/ai.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { aiAnalyzeSchema } from '../dto/ai.dto';
import { aiService } from '../container';

const aiController = new AiController(aiService);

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