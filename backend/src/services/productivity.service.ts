import type {
  CalendarEventDto,
  ChatMessageDto,
  ConversationDto,
  CreateCalendarEventInput,
  SendMessageInput,
  UpdateCalendarEventStatusInput,
  UpdateSettingsInput,
  UserSettingsDto,
} from '../dto/productivity.dto';
import type { CalendarRepository } from '../repositories/calendar.repository';
import type { ConversationRecord, MessagesRepository } from '../repositories/messages.repository';
import type { PatientRepository } from '../repositories/patient.repository';
import type { SettingsRepository } from '../repositories/settings.repository';
import type { UserRepository } from '../repositories/user.repository';
import { HttpError } from '../utils/http-error';
import {
  ensureConversationsForPatientRecords,
} from './care-link.service';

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
    private readonly userRepository: UserRepository,
    private readonly patientRepository: PatientRepository,
  ) {}

  async listCalendarEvents(context: ProductivityContext): Promise<CalendarEventDto[]> {
    const isPatientOnly =
      context.roles.includes('paciente') &&
      !context.roles.includes('medico') &&
      !context.roles.includes('admin');

    if (isPatientOnly) {
      const linkedPatients = await this.patientRepository.findManyByLinkedUser(context.userProfileId);
      const patient = linkedPatients[0];

      if (!patient) {
        return [];
      }

      const events = await this.calendarRepository.findManyForPatient(patient.id, patient.fullName);
      return events
        .filter((event) => event.status !== 'realizada')
        .map((event) => this.mapCalendarEvent(event));
    }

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

  async updateCalendarEventStatus(
    context: ProductivityContext,
    eventId: string,
    input: UpdateCalendarEventStatusInput,
  ): Promise<CalendarEventDto> {
    if (!context.roles.includes('admin') && !context.roles.includes('medico')) {
      throw new HttpError(403, 'No tienes permisos para actualizar eventos.');
    }

    const event = await this.calendarRepository.updateStatus(
      eventId,
      context.userProfileId,
      input.status,
    );

    if (!event) {
      throw new HttpError(404, 'Evento no encontrado.');
    }

    return this.mapCalendarEvent(event);
  }

  async listConversations(context: ProductivityContext): Promise<ConversationDto[]> {
    await this.ensureConversationsForContext(context);
    const conversations = await this.messagesRepository.findConversationsByOwner(context.userProfileId);
    const deduped = await this.dedupeConversations(conversations);
    return deduped.map((conversation) => this.mapConversation(conversation));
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

    const messages = await this.messagesRepository.findMessagesByThread(conversation.threadId);
    return messages.map((message) => this.mapMessage(message, conversationId));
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
    const message = await this.messagesRepository.createMessage(
      conversationId,
      conversation.threadId,
      sender,
      input.content,
    );

    await this.messagesRepository.touchConversationsByThread(conversation.threadId);

    if (conversation.peerUserProfileId) {
      await this.messagesRepository.incrementUnreadForPeer(
        conversation.threadId,
        conversation.peerUserProfileId,
      );
    }

    return this.mapMessage(message, conversationId);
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
    const { email: _ignoredEmail, ...rest } = input;
    const settings = await this.settingsRepository.upsert(context.userProfileId, {
      ...rest,
      email: context.email,
    });
    return this.mapSettings(settings);
  }

  private async ensureConversationsForContext(context: ProductivityContext): Promise<void> {
    const isPatientOnly =
      context.roles.includes('paciente') &&
      !context.roles.includes('medico') &&
      !context.roles.includes('admin');

    if (isPatientOnly) {
      const patients = await this.patientRepository.findManyByLinkedUser(context.userProfileId);
      await ensureConversationsForPatientRecords(this.messagesRepository, this.userRepository, patients);
      return;
    }

    if (context.roles.includes('medico') || context.roles.includes('admin')) {
      const patients = context.roles.includes('admin')
        ? await this.patientRepository.findManyAll()
        : await this.patientRepository.findManyByOwner(context.userProfileId);

      await ensureConversationsForPatientRecords(this.messagesRepository, this.userRepository, patients);
    }
  }

  private async dedupeConversations(conversations: ConversationRecord[]): Promise<ConversationRecord[]> {
    const groups = new Map<string, ConversationRecord[]>();

    for (const conversation of conversations) {
      const key = conversation.peerUserProfileId
        ? `peer:${conversation.peerUserProfileId}`
        : `name:${conversation.name.trim().toLowerCase()}`;
      const bucket = groups.get(key) ?? [];
      bucket.push(conversation);
      groups.set(key, bucket);
    }

    const deduped: ConversationRecord[] = [];

    for (const group of groups.values()) {
      if (group.length === 1) {
        deduped.push(group[0]);
        continue;
      }

      const sorted = [...group].sort((left, right) => {
        if (left.peerUserProfileId && !right.peerUserProfileId) {
          return -1;
        }

        if (!left.peerUserProfileId && right.peerUserProfileId) {
          return 1;
        }

        return right.updatedAt.getTime() - left.updatedAt.getTime();
      });

      const kept = { ...sorted[0] };
      kept.unreadCount = group.reduce((sum, item) => sum + item.unreadCount, 0);
      deduped.push(kept);

      for (const duplicate of sorted.slice(1)) {
        await this.messagesRepository.deleteConversation(duplicate.id);
      }
    }

    return deduped.sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime());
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
    threadId: string;
    peerUserProfileId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): ConversationDto {
    return {
      id: conversation.id,
      name: conversation.name,
      role: conversation.participantRole as ConversationDto['role'],
      unread: conversation.unreadCount,
      threadId: conversation.threadId,
      peerUserProfileId: conversation.peerUserProfileId,
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
    };
  }

  private mapMessage(
    message: {
      id: string;
      conversationId: string;
      sender: string;
      content: string;
      createdAt: Date;
    },
    conversationId: string,
  ): ChatMessageDto {
    return {
      id: message.id,
      conversationId,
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
    theme: 'light' | 'dark';
    language: 'es' | 'en';
  }): UserSettingsDto {
    return {
      displayName: settings.displayName,
      roleLabel: settings.roleLabel,
      email: settings.email,
      notifications: settings.notifications,
      emailUpdates: settings.emailUpdates,
      compactMode: settings.compactMode,
      accent: settings.accent,
      theme: settings.theme,
      language: settings.language,
    };
  }
}
