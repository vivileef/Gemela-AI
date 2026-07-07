import type {
  CalendarEventDto,
  ChatMessageDto,
  ConversationDto,
  CreateCalendarEventInput,
  SendMessageInput,
  UpdateCalendarEventStatusInput,
  UpdateCalendarEventInput,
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

  async updateCalendarEvent(
    context: ProductivityContext,
    eventId: string,
    input: UpdateCalendarEventInput,
  ): Promise<CalendarEventDto> {
    if (!context.roles.includes('admin') && !context.roles.includes('medico')) {
      throw new HttpError(403, 'No tienes permisos para actualizar eventos.');
    }

    const event = await this.calendarRepository.update(eventId, context.userProfileId, input);

    if (!event) {
      throw new HttpError(404, 'Evento no encontrado.');
    }

    return this.mapCalendarEvent(event);
  }

  async deleteCalendarEvent(context: ProductivityContext, eventId: string): Promise<void> {
    if (!context.roles.includes('admin') && !context.roles.includes('medico')) {
      throw new HttpError(403, 'No tienes permisos para eliminar eventos.');
    }

    const deleted = await this.calendarRepository.delete(eventId, context.userProfileId);

    if (!deleted) {
      throw new HttpError(404, 'Evento no encontrado.');
    }
  }

  async listConversations(context: ProductivityContext): Promise<ConversationDto[]> {
    let conversations = await this.messagesRepository.findConversationsByOwner(context.userProfileId);

    if (this.shouldEnsureConversations(conversations)) {
      await this.ensureConversationsForContext(context);
      conversations = await this.messagesRepository.findConversationsByOwner(context.userProfileId);
    }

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
    const uniqueMessages = new Map<string, (typeof messages)[number]>();

    for (const message of messages) {
      uniqueMessages.set(message.id, message);
    }

    return [...uniqueMessages.values()]
      .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
      .map((message) => this.mapMessage(message, conversationId));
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

  private shouldEnsureConversations(conversations: ConversationRecord[]): boolean {
    if (conversations.length === 0) {
      return true;
    }

    return conversations.some(
      (conversation) => !conversation.peerUserProfileId && conversation.name.trim().length > 0,
    );
  }

  private normalizeConversationName(name: string): string {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private async dedupeConversations(conversations: ConversationRecord[]): Promise<ConversationRecord[]> {
    if (conversations.length <= 1) {
      return conversations;
    }

    const nameCounts = new Map<string, number>();
    const peerCounts = new Map<string, number>();

    for (const conversation of conversations) {
      const nameKey = this.normalizeConversationName(conversation.name);
      nameCounts.set(nameKey, (nameCounts.get(nameKey) ?? 0) + 1);

      if (conversation.peerUserProfileId) {
        peerCounts.set(
          conversation.peerUserProfileId,
          (peerCounts.get(conversation.peerUserProfileId) ?? 0) + 1,
        );
      }
    }

    const hasDuplicateNames = [...nameCounts.values()].some((count) => count > 1);
    const hasDuplicatePeers = [...peerCounts.values()].some((count) => count > 1);

    if (!hasDuplicateNames && !hasDuplicatePeers) {
      return conversations;
    }

    const parent = new Map<number, number>();

    function find(index: number): number {
      let root = index;

      while (parent.get(root) !== root) {
        root = parent.get(root)!;
      }

      let current = index;
      while (parent.get(current) !== root) {
        const next = parent.get(current)!;
        parent.set(current, root);
        current = next;
      }

      return root;
    }

    function union(left: number, right: number): void {
      const leftRoot = find(left);
      const rightRoot = find(right);

      if (leftRoot !== rightRoot) {
        parent.set(leftRoot, rightRoot);
      }
    }

    for (let index = 0; index < conversations.length; index += 1) {
      parent.set(index, index);
    }

    const byPeer = new Map<string, number>();
    const byName = new Map<string, number>();

    for (let index = 0; index < conversations.length; index += 1) {
      const conversation = conversations[index];

      if (conversation.peerUserProfileId) {
        const existingPeer = byPeer.get(conversation.peerUserProfileId);

        if (existingPeer !== undefined) {
          union(index, existingPeer);
        } else {
          byPeer.set(conversation.peerUserProfileId, index);
        }
      }

      const nameKey = this.normalizeConversationName(conversation.name);
      const existingName = byName.get(nameKey);

      if (existingName !== undefined) {
        union(index, existingName);
      } else {
        byName.set(nameKey, index);
      }
    }

    const groups = new Map<number, ConversationRecord[]>();

    for (let index = 0; index < conversations.length; index += 1) {
      const root = find(index);
      const bucket = groups.get(root) ?? [];
      bucket.push(conversations[index]);
      groups.set(root, bucket);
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
        if (duplicate.threadId !== kept.threadId) {
          await this.messagesRepository.moveMessagesBetweenThreads(
            duplicate.threadId,
            kept.threadId,
            kept.id,
          );
        }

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
