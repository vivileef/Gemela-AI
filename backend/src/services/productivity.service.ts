import type {
  CalendarEventDto,
  ChatMessageDto,
  ConversationDto,
  CreateCalendarEventInput,
  SendMessageInput,
  UpdateSettingsInput,
  UserSettingsDto,
} from '../dto/productivity.dto';
import type { CalendarRepository } from '../repositories/calendar.repository';
import type { MessagesRepository } from '../repositories/messages.repository';
import type { SettingsRepository } from '../repositories/settings.repository';
import { HttpError } from '../utils/http-error';

interface ProductivityContext {
  userProfileId: string;
  roles: string[];
  email: string;
  fullName: string;
}

function roleLabelFromCode(role: string): string {
  return {
    admin: 'Administrador',
    medico: 'Médico',
    paciente: 'Paciente',
  }[role] ?? 'Usuario';
}

export class ProductivityService {
  constructor(
    private readonly calendarRepository: CalendarRepository,
    private readonly messagesRepository: MessagesRepository,
    private readonly settingsRepository: SettingsRepository,
  ) {}

  async listCalendarEvents(context: ProductivityContext): Promise<CalendarEventDto[]> {
    const events = await this.calendarRepository.findManyByOwner(context.userProfileId);
    return events.map((event) => this.mapCalendarEvent(event));
  }

  async createCalendarEvent(
    context: ProductivityContext,
    input: CreateCalendarEventInput,
  ): Promise<CalendarEventDto> {
    if (!context.roles.includes('admin') && !context.roles.includes('medico')) {
      throw new HttpError(403, 'No tienes permisos para crear eventos.');
    }

    const event = await this.calendarRepository.create(context.userProfileId, input);
    return this.mapCalendarEvent(event);
  }

  async listConversations(context: ProductivityContext): Promise<ConversationDto[]> {
    let conversations = await this.messagesRepository.findConversationsByOwner(context.userProfileId);

    if (conversations.length === 0) {
      await this.seedDefaultConversations(context);
      conversations = await this.messagesRepository.findConversationsByOwner(context.userProfileId);
    }

    return conversations.map((conversation) => this.mapConversation(conversation));
  }

  async listMessages(context: ProductivityContext, conversationId: string): Promise<ChatMessageDto[]> {
    const conversation = await this.messagesRepository.findConversationById(
      conversationId,
      context.userProfileId,
    );

    if (!conversation) {
      throw new HttpError(404, 'Conversación no encontrada.');
    }

    await this.messagesRepository.resetUnread(conversationId);

    const messages = await this.messagesRepository.findMessagesByConversation(conversationId);
    return messages.map((message) => this.mapMessage(message));
  }

  async sendMessage(
    context: ProductivityContext,
    conversationId: string,
    input: SendMessageInput,
  ): Promise<ChatMessageDto> {
    const conversation = await this.messagesRepository.findConversationById(
      conversationId,
      context.userProfileId,
    );

    if (!conversation) {
      throw new HttpError(404, 'Conversación no encontrada.');
    }

    const sender = context.roles.includes('paciente') ? 'paciente' : 'medico';
    const message = await this.messagesRepository.createMessage(conversationId, sender, input.content);
    await this.messagesRepository.touchConversation(conversationId);

    if (sender !== conversation.participantRole) {
      await this.messagesRepository.incrementUnread(conversationId);
    }

    return this.mapMessage(message);
  }

  async getSettings(context: ProductivityContext): Promise<UserSettingsDto> {
    const primaryRole = context.roles[0] ?? 'paciente';
    let settings = await this.settingsRepository.findByUserProfileId(context.userProfileId);

    if (!settings) {
      settings = await this.settingsRepository.createDefaults(
        context.userProfileId,
        context.fullName,
        context.email,
        roleLabelFromCode(primaryRole),
      );
    }

    return this.mapSettings(settings);
  }

  async updateSettings(context: ProductivityContext, input: UpdateSettingsInput): Promise<UserSettingsDto> {
    const settings = await this.settingsRepository.upsert(context.userProfileId, input);
    return this.mapSettings(settings);
  }

  private async seedDefaultConversations(context: ProductivityContext): Promise<void> {
    const isPaciente = context.roles.includes('paciente') && !context.roles.includes('medico');

    if (isPaciente) {
      const conv = await this.messagesRepository.seedConversation(
        context.userProfileId,
        'Dra. Ana Torres',
        'medico',
      );
      await this.messagesRepository.seedMessage(
        conv.id,
        'medico',
        'Hola, recuerda registrar cualquier cambio en tu ciclo o síntomas nuevos.',
        '2026-06-29T08:30:00.000Z',
      );
      return;
    }

    const conv1 = await this.messagesRepository.seedConversation(
      context.userProfileId,
      'María José García',
      'paciente',
      2,
    );
    await this.messagesRepository.seedMessage(
      conv1.id,
      'paciente',
      'Doctora, he notado cambios leves en el ciclo esta semana.',
      '2026-06-29T08:15:00.000Z',
    );
    await this.messagesRepository.seedMessage(
      conv1.id,
      'medico',
      'Gracias por avisar. Registra la fecha y cualquier síntoma asociado.',
      '2026-06-29T08:30:00.000Z',
    );

    const conv2 = await this.messagesRepository.seedConversation(
      context.userProfileId,
      'Equipo de laboratorio',
      'sistema',
    );
    await this.messagesRepository.seedMessage(
      conv2.id,
      'sistema',
      'Resultados de laboratorio disponibles para revisión.',
      '2026-06-28T14:00:00.000Z',
    );
  }

  private mapCalendarEvent(event: {
    id: string;
    patientId: string | null;
    patientName: string;
    title: string;
    date: string;
    time: string;
    location: string;
    status: string;
    notes: string;
    createdAt: Date;
    updatedAt: Date;
  }): CalendarEventDto {
    return {
      id: event.id,
      patientId: event.patientId,
      patientName: event.patientName,
      title: event.title,
      date: event.date,
      time: event.time,
      location: event.location,
      status: event.status as CalendarEventDto['status'],
      notes: event.notes,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString(),
    };
  }

  private mapConversation(conversation: {
    id: string;
    name: string;
    participantRole: string;
    unreadCount: number;
    createdAt: Date;
    updatedAt: Date;
  }): ConversationDto {
    return {
      id: conversation.id,
      name: conversation.name,
      role: conversation.participantRole as ConversationDto['role'],
      unread: conversation.unreadCount,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    };
  }

  private mapMessage(message: {
    id: string;
    conversationId: string;
    sender: string;
    content: string;
    createdAt: Date;
  }): ChatMessageDto {
    return {
      id: message.id,
      conversationId: message.conversationId,
      sender: message.sender as ChatMessageDto['sender'],
      content: message.content,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private mapSettings(settings: {
    displayName: string;
    roleLabel: string;
    email: string;
    notifications: boolean;
    emailUpdates: boolean;
    compactMode: boolean;
    accent: 'purple' | 'violet';
  }): UserSettingsDto {
    return {
      displayName: settings.displayName,
      roleLabel: settings.roleLabel,
      email: settings.email,
      notifications: settings.notifications,
      emailUpdates: settings.emailUpdates,
      compactMode: settings.compactMode,
      accent: settings.accent,
    };
  }
}
