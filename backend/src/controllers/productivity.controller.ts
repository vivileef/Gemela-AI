import type { Request, Response } from 'express';
import type { ProductivityService } from '../services/productivity.service';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

function getContext(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
  }

  return {
    userProfileId: req.auth.userProfileId,
    roles: req.auth.roles,
    email: req.auth.email,
    fullName: req.auth.fullName ?? req.auth.email,
  };
}

export class CalendarController {
  constructor(private readonly productivityService: ProductivityService) {}

  listEvents = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const events = await this.productivityService.listCalendarEvents(getContext(req));
    res.status(200).json({ data: events });
  });

  createEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const event = await this.productivityService.createCalendarEvent(getContext(req), req.body);
    res.status(201).json({
      message: 'Evento registrado correctamente.',
      data: event,
    });
  });

  updateEventStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    const event = await this.productivityService.updateCalendarEventStatus(getContext(req), eventId, req.body);
    res.status(200).json({
      message: 'Estado del evento actualizado correctamente.',
      data: event,
    });
  });

  updateEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    const event = await this.productivityService.updateCalendarEvent(getContext(req), eventId, req.body);
    res.status(200).json({
      message: 'Evento actualizado correctamente.',
      data: event,
    });
  });

  deleteEvent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    await this.productivityService.deleteCalendarEvent(getContext(req), eventId);
    res.status(200).json({
      message: 'Evento eliminado correctamente.',
    });
  });
}

export class MessagesController {
  constructor(private readonly productivityService: ProductivityService) {}

  listConversations = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const conversations = await this.productivityService.listConversations(getContext(req));
    res.status(200).json({ data: conversations });
  });

  listMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const conversationId = Array.isArray(req.params.conversationId)
      ? req.params.conversationId[0]
      : req.params.conversationId;
    const messages = await this.productivityService.listMessages(getContext(req), conversationId);
    res.status(200).json({ data: messages });
  });

  sendMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const conversationId = Array.isArray(req.params.conversationId)
      ? req.params.conversationId[0]
      : req.params.conversationId;
    const message = await this.productivityService.sendMessage(getContext(req), conversationId, req.body);
    res.status(201).json({
      message: 'Mensaje enviado correctamente.',
      data: message,
    });
  });
}

export class SettingsController {
  constructor(private readonly productivityService: ProductivityService) {}

  getSettings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const settings = await this.productivityService.getSettings(getContext(req));
    res.status(200).json({ data: settings });
  });

  updateSettings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const settings = await this.productivityService.updateSettings(getContext(req), req.body);
    res.status(200).json({
      message: 'Configuración guardada correctamente.',
      data: settings,
    });
  });
}
