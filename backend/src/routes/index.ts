import { Router } from 'express';
import { authRouter } from './auth.routes';
import { healthRouter } from './health.routes';
import { aiRouter } from './ai.routes';
import { reportsRouter } from './reports.routes';
import { patientsRouter } from './patients.routes';
import { calendarRouter, messagesRouter, settingsRouter } from './productivity.routes';
import { notificationsRouter } from './notifications.routes';
import { dashboardRouter } from './dashboard.routes';
import { auditRouter } from './audit.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/patients', patientsRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/calendar', calendarRouter);
apiRouter.use('/messages', messagesRouter);
apiRouter.use('/settings', settingsRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/audit', auditRouter);
apiRouter.use('/dashboard', dashboardRouter);