import { Router } from 'express';
import { DashboardController } from '../controllers/dashboard.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { dashboardService } from '../container';

const dashboardController = new DashboardController(dashboardService);

export const dashboardRouter = Router();

dashboardRouter.use(createRateLimiter(), authenticateRequest);

dashboardRouter.get(
  '/summary',
  authorizeRoles('admin', 'medico'),
  dashboardController.clinicalSummary,
);
