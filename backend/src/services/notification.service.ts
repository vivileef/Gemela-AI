import type { DismissNotificationsInput, NotificationDto } from '../dto/notification.dto';
import type { AiReportRepository } from '../repositories/ai-report.repository';
import type { CalendarRepository } from '../repositories/calendar.repository';
import type { MessagesRepository } from '../repositories/messages.repository';
import type { NotificationDismissalRepository } from '../repositories/notification-dismissal.repository';
import type { PatientRepository } from '../repositories/patient.repository';

interface NotificationContext {
  userProfileId: string;
  roles: string[];
}

function isPatientOnly(roles: string[]): boolean {
  return roles.includes('paciente') && !roles.includes('medico') && !roles.includes('admin');
}

function parseEventDateTime(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0);
}

function isUpcomingEvent(date: string, time: string, status: string): boolean {
  if (status === 'realizada') {
    return false;
  }

  const eventDate = parseEventDateTime(date, time);
  const now = new Date();
  const horizon = new Date(now);
  horizon.setDate(horizon.getDate() + 14);

  return eventDate >= now && eventDate <= horizon;
}

function isRecentReport(createdAt: Date, days = 14): boolean {
  const threshold = new Date();
  threshold.setDate(threshold.getDate() - days);
  return createdAt >= threshold;
}

export class NotificationService {
  constructor(
    private readonly calendarRepository: CalendarRepository,
    private readonly messagesRepository: MessagesRepository,
    private readonly aiReportRepository: AiReportRepository,
    private readonly patientRepository: PatientRepository,
    private readonly notificationDismissalRepository: NotificationDismissalRepository,
  ) {}

  async list(context: NotificationContext): Promise<NotificationDto[]> {
    const notifications = isPatientOnly(context.roles)
      ? await this.listForPatient(context)
      : await this.listForClinical(context);

    const dismissedIds = new Set(await this.notificationDismissalRepository.findDismissedIds(context.userProfileId));
    return notifications.filter((notification) => !dismissedIds.has(notification.id));
  }

  async dismiss(context: NotificationContext, input: DismissNotificationsInput): Promise<void> {
    await this.notificationDismissalRepository.dismiss(context.userProfileId, input.ids);
  }

  private async listForPatient(context: NotificationContext): Promise<NotificationDto[]> {
    const notifications: NotificationDto[] = [];
    const linkedPatients = await this.patientRepository.findManyByLinkedUser(context.userProfileId);
    const patient = linkedPatients[0];

    const conversations = await this.messagesRepository.findConversationsByOwner(context.userProfileId);

    for (const conversation of conversations.filter((entry) => entry.unreadCount > 0)) {
      notifications.push({
        id: `message-${conversation.id}`,
        type: 'message',
        title: 'Mensaje nuevo',
        body: `${conversation.name}: ${conversation.unreadCount} sin leer`,
        href: '/messages',
        createdAt: conversation.updatedAt.toISOString(),
      });
    }

    if (patient) {
      const reports = await this.aiReportRepository.findManyByLinkedPatientUser(context.userProfileId);

      for (const report of reports.filter((entry) => isRecentReport(entry.createdAt))) {
        notifications.push({
          id: `report-${report.id}`,
          type: 'report',
          title: 'Nuevo reporte IA',
          body: `Tu análisis está disponible (${report.healthScore}/100).`,
          href: '/reports',
          createdAt: report.createdAt.toISOString(),
        });
      }

      const appointments = await this.calendarRepository.findManyForPatient(patient.id, patient.fullName);

      for (const appointment of appointments.filter((entry) =>
        isUpcomingEvent(entry.date, entry.time, entry.status),
      )) {
        notifications.push({
          id: `appointment-${appointment.id}`,
          type: 'appointment',
          title: 'Próxima cita',
          body: `${appointment.title} · ${appointment.date} ${appointment.time}`,
          href: '/calendar',
          createdAt: appointment.updatedAt.toISOString(),
        });
      }
    }

    return this.sortNotifications(notifications);
  }

  private async listForClinical(context: NotificationContext): Promise<NotificationDto[]> {
    const notifications: NotificationDto[] = [];
    const [patients, conversations, events] = await Promise.all([
      this.patientRepository.findManyByOwner(context.userProfileId),
      this.messagesRepository.findConversationsByOwner(context.userProfileId),
      this.calendarRepository.findManyByOwner(context.userProfileId),
    ]);

    for (const patient of patients.filter((entry) => entry.riskLevel === 'high').slice(0, 3)) {
      notifications.push({
        id: `risk-${patient.id}`,
        type: 'risk',
        title: 'Alerta clínica',
        body: `${patient.fullName} requiere revisión prioritaria.`,
        href: '/digital-twins',
        createdAt: patient.updatedAt.toISOString(),
      });
    }

    for (const conversation of conversations.filter((entry) => entry.unreadCount > 0).slice(0, 3)) {
      notifications.push({
        id: `message-${conversation.id}`,
        type: 'message',
        title: 'Mensaje nuevo',
        body: `${conversation.name}: ${conversation.unreadCount} sin leer`,
        href: '/messages',
        createdAt: conversation.updatedAt.toISOString(),
      });
    }

    const today = new Date().toISOString().slice(0, 10);

    for (const event of events.filter(
      (entry) => entry.date === today && entry.status !== 'realizada',
    )) {
      notifications.push({
        id: `appointment-${event.id}`,
        type: 'appointment',
        title: 'Cita hoy',
        body: `${event.patientName}: ${event.title} a las ${event.time}`,
        href: '/calendar',
        createdAt: event.updatedAt.toISOString(),
      });
    }

    return this.sortNotifications(notifications);
  }

  private sortNotifications(notifications: NotificationDto[]): NotificationDto[] {
    return notifications.sort(
      (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
    );
  }
}
