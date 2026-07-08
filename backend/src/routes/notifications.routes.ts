import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { notificationService } from '../container';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { dismissNotificationsSchema } from '../dto/notification.dto';

const notificationController = new NotificationController(notificationService);

export const notificationsRouter = Router();

notificationsRouter.use(
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico', 'paciente'),
);
notificationsRouter.get('/', notificationController.list);
notificationsRouter.post(
  '/dismiss',
  validateBody(dismissNotificationsSchema),
  notificationController.dismiss,
);
