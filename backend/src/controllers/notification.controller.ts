import type { Request, Response } from 'express';
import type { NotificationService } from '../services/notification.service';
import { dismissNotificationsSchema } from '../dto/notification.dto';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

function getContext(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
  }

  return {
    userProfileId: req.auth.userProfileId,
    roles: req.auth.roles,
  };
}

export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const notifications = await this.notificationService.list(getContext(req));
    res.status(200).json({ data: notifications });
  });

  dismiss = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const input = dismissNotificationsSchema.parse(req.body);
    await this.notificationService.dismiss(getContext(req), input);
    res.status(200).json({ message: 'Notificaciones descartadas.' });
  });
}
