import { Router } from 'express';
import {
  CalendarController,
  MessagesController,
  SettingsController,
} from '../controllers/productivity.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { validateBody } from '../middleware/validate.middleware';
import {
  createCalendarEventSchema,
  sendMessageSchema,
  updateCalendarEventStatusSchema,
  updateSettingsSchema,
} from '../dto/productivity.dto';
import { productivityService } from '../container';

const calendarController = new CalendarController(productivityService);
const messagesController = new MessagesController(productivityService);
const settingsController = new SettingsController(productivityService);

export const calendarRouter = Router();
export const messagesRouter = Router();
export const settingsRouter = Router();

calendarRouter.use(createRateLimiter(), authenticateRequest);
calendarRouter.get('/events', authorizeRoles('admin', 'medico', 'paciente'), calendarController.listEvents);
calendarRouter.post(
  '/events',
  authorizeRoles('admin', 'medico'),
  validateBody(createCalendarEventSchema),
  calendarController.createEvent,
);
calendarRouter.patch(
  '/events/:eventId/status',
  authorizeRoles('admin', 'medico'),
  validateBody(updateCalendarEventStatusSchema),
  calendarController.updateEventStatus,
);

messagesRouter.use(createRateLimiter(), authenticateRequest, authorizeRoles('admin', 'medico', 'paciente'));
messagesRouter.get('/conversations', messagesController.listConversations);
messagesRouter.get('/conversations/:conversationId/messages', messagesController.listMessages);
messagesRouter.post(
  '/conversations/:conversationId/messages',
  validateBody(sendMessageSchema),
  messagesController.sendMessage,
);

settingsRouter.use(createRateLimiter(), authenticateRequest, authorizeRoles('admin', 'medico', 'paciente'));
settingsRouter.get('/', settingsController.getSettings);
settingsRouter.put('/', validateBody(updateSettingsSchema), settingsController.updateSettings);
