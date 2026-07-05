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
import type { PatientRepository } from '../repositories/patient.repository';
import type { SettingsRepository } from '../repositories/settings.repository';
import type { UserRepository } from '../repositories/user.repository';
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
      return events.map((event) => this.mapCalendarEvent(event));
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

  private async seedDefaultConversations(context: ProductivityContext): Promise<void> {
    const isPaciente = context.roles.includes('paciente') && !context.roles.includes('medico');
    const medicoProfile = await this.userRepository.findByEmail('ana.torres@gemela.ai');
    const pacienteProfile = await this.userRepository.findByEmail('maria.garcia@gemela.ai');

    if (isPaciente && medicoProfile) {
      const medicoConv = await this.messagesRepository.createLinkedConversation({
        ownerUserProfileId: context.userProfileId,
        peerUserProfileId: medicoProfile.id,
        name: medicoProfile.fullName,
        participantRole: 'medico',
      });

      await this.messagesRepository.createLinkedConversation({
        ownerUserProfileId: medicoProfile.id,
        peerUserProfileId: context.userProfileId,
        name: context.fullName,
        participantRole: 'paciente',
        threadId: medicoConv.threadId,
      });

      await this.messagesRepository.seedMessage(
        medicoConv.id,
        medicoConv.threadId,
        'medico',
        'Hola, recuerda registrar cualquier cambio en tu ciclo o síntomas nuevos.',
        '2026-06-29T08:30:00.000Z',
      );
      return;
    }

    if (pacienteProfile) {
      const medicoConv = await this.messagesRepository.createLinkedConversation({
        ownerUserProfileId: context.userProfileId,
        peerUserProfileId: pacienteProfile.id,
        name: pacienteProfile.fullName,
        participantRole: 'paciente',
        unreadCount: 0,
      });

      await this.messagesRepository.createLinkedConversation({
        ownerUserProfileId: pacienteProfile.id,
        peerUserProfileId: context.userProfileId,
        name: context.fullName,
        participantRole: 'medico',
        threadId: medicoConv.threadId,
      });

      await this.messagesRepository.seedMessage(
        medicoConv.id,
        medicoConv.threadId,
        'paciente',
        'Doctora, he notado cambios leves en el ciclo esta semana.',
        '2026-06-29T08:15:00.000Z',
      );
      await this.messagesRepository.seedMessage(
        medicoConv.id,
        medicoConv.threadId,
        'medico',
        'Gracias por avisar. Registra la fecha y cualquier síntoma asociado.',
        '2026-06-29T08:30:00.000Z',
      );
    }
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
