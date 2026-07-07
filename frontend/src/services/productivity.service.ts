import { apiFetch, ApiError } from '@/lib/api';
import { getAuthToken, mapServiceError } from '@/services/service.utils';
import type { CalendarEvent, ChatMessage, Conversation, EventStatus, UserSettings } from '@/types';

export class ProductivityServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProductivityServiceError';
  }
}

interface CalendarEventDto {
  id: string;
  patientId: string | null;
  patientName: string;
  title: string;
  date: string;
  time: string;
  location: string;
  status: EventStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface ConversationDto {
  id: string;
  name: string;
  role: Conversation['role'];
  unread: number;
  createdAt: string;
  updatedAt: string;
}

interface ChatMessageDto {
  id: string;
  conversationId: string;
  sender: ChatMessage['sender'];
  content: string;
  createdAt: string;
}

function mapCalendarEvent(event: CalendarEventDto): CalendarEvent {
  return {
    id: event.id,
    title: event.title,
    patientName: event.patientName,
    date: event.date,
    time: event.time,
    location: event.location,
    status: event.status,
    notes: event.notes,
  };
}

function mapConversation(conversation: ConversationDto): Conversation {
  return {
    id: conversation.id,
    name: conversation.name,
    role: conversation.role,
    unread: conversation.unread,
  };
}

function mapMessage(message: ChatMessageDto): ChatMessage {
  return {
    id: message.id,
    conversationId: message.conversationId,
    sender: message.sender,
    content: message.content,
    createdAt: message.createdAt,
  };
}

function normalizeSettings(settings: UserSettings): UserSettings {
  return {
    ...settings,
    theme: settings.theme ?? 'dark',
    language: settings.language ?? 'es',
    accent: settings.accent ?? 'purple',
  };
}

export class ProductivityService {
  async listEvents(): Promise<CalendarEvent[]> {
    const token = getAuthToken();

    if (!token) {
      return [];
    }

    try {
      const events = await apiFetch<CalendarEventDto[]>('/api/calendar/events', { token });
      return events.map(mapCalendarEvent);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw new ProductivityServiceError('Tu sesión expiró. Vuelve a iniciar sesión.');
      }

      mapServiceError(error, 'No fue posible cargar los eventos del calendario.', ProductivityServiceError);
    }
  }

  async createEvent(
    event: Omit<CalendarEvent, 'id'> & { patientId?: string },
  ): Promise<CalendarEvent> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para crear eventos.');
    }

    try {
      const created = await apiFetch<CalendarEventDto>('/api/calendar/events', {
        method: 'POST',
        token,
        body: {
          patientId: event.patientId,
          patientName: event.patientName,
          title: event.title,
          date: event.date,
          time: event.time,
          location: event.location,
          status: event.status,
          notes: event.notes,
        },
      });

      return mapCalendarEvent(created);
    } catch (error) {
      mapServiceError(error, 'No fue posible guardar el evento.', ProductivityServiceError);
    }
  }

  async updateEventStatus(eventId: string, status: EventStatus): Promise<CalendarEvent> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para actualizar eventos.');
    }

    try {
      const updated = await apiFetch<CalendarEventDto>(`/api/calendar/events/${eventId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });

      return mapCalendarEvent(updated);
    } catch (error) {
      mapServiceError(error, 'No fue posible actualizar el evento.', ProductivityServiceError);
    }
  }

  async updateEvent(
    eventId: string,
    event: Omit<CalendarEvent, 'id'> & { patientId?: string },
  ): Promise<CalendarEvent> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para actualizar eventos.');
    }

    try {
      const updated = await apiFetch<CalendarEventDto>(`/api/calendar/events/${eventId}`, {
        method: 'PUT',
        token,
        body: {
          patientId: event.patientId,
          patientName: event.patientName,
          title: event.title,
          date: event.date,
          time: event.time,
          location: event.location,
          status: event.status,
          notes: event.notes,
        },
      });

      return mapCalendarEvent(updated);
    } catch (error) {
      mapServiceError(error, 'No fue posible actualizar el evento.', ProductivityServiceError);
    }
  }

  async deleteEvent(eventId: string): Promise<void> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para eliminar eventos.');
    }

    try {
      await apiFetch(`/api/calendar/events/${eventId}`, {
        method: 'DELETE',
        token,
      });
    } catch (error) {
      mapServiceError(error, 'No fue posible eliminar el evento.', ProductivityServiceError);
    }
  }

  async listConversations(): Promise<Conversation[]> {
    const token = getAuthToken();

    if (!token) {
      return [];
    }

    try {
      const conversations = await apiFetch<ConversationDto[]>('/api/messages/conversations', { token });
      return conversations.map(mapConversation);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw new ProductivityServiceError('Tu sesión expiró. Vuelve a iniciar sesión.');
      }

      mapServiceError(error, 'No fue posible cargar las conversaciones.', ProductivityServiceError);
    }
  }

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    const token = getAuthToken();

    if (!token) {
      return [];
    }

    try {
      const messages = await apiFetch<ChatMessageDto[]>(
        `/api/messages/conversations/${conversationId}/messages`,
        { token },
      );
      return messages.map(mapMessage);
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar los mensajes.', ProductivityServiceError);
    }
  }

  async sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para enviar mensajes.');
    }

    try {
      const message = await apiFetch<ChatMessageDto>(
        `/api/messages/conversations/${conversationId}/messages`,
        {
          method: 'POST',
          token,
          body: { content },
        },
      );

      return mapMessage(message);
    } catch (error) {
      mapServiceError(error, 'No fue posible enviar el mensaje.', ProductivityServiceError);
    }
  }

  async getSettings(): Promise<UserSettings> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para cargar la configuración.');
    }

    try {
      return normalizeSettings(await apiFetch<UserSettings>('/api/settings', { token }));
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar la configuración.', ProductivityServiceError);
    }
  }

  async saveSettings(settings: UserSettings): Promise<UserSettings> {
    const token = getAuthToken();

    if (!token) {
      throw new ProductivityServiceError('Debes iniciar sesión para guardar la configuración.');
    }

    try {
      return normalizeSettings(
        await apiFetch<UserSettings>('/api/settings', {
          method: 'PUT',
          token,
          body: normalizeSettings(settings),
        }),
      );
    } catch (error) {
      mapServiceError(error, 'No fue posible guardar la configuración.', ProductivityServiceError);
    }
  }
}

export const productivityService = new ProductivityService();
