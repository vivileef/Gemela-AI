import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { notificationService } from '../container';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';

const notificationController = new NotificationController(notificationService);

export const notificationsRouter = Router();

notificationsRouter.use(
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico', 'paciente'),
);
notificationsRouter.get('/', notificationController.list);
