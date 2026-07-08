import { describe, expect, it, vi } from 'vitest';
import { NotificationService } from '../services/notification.service';

function createService(overrides: Partial<{
  calendarRepository: Record<string, unknown>;
  messagesRepository: Record<string, unknown>;
  aiReportRepository: Record<string, unknown>;
  patientRepository: Record<string, unknown>;
  notificationDismissalRepository: Record<string, unknown>;
}> = {}) {
  const calendarRepository = {
    findManyByOwner: vi.fn().mockResolvedValue([]),
    findManyForPatient: vi.fn().mockResolvedValue([]),
    ...overrides.calendarRepository,
  };
  const messagesRepository = {
    findConversationsByOwner: vi.fn().mockResolvedValue([]),
    ...overrides.messagesRepository,
  };
  const aiReportRepository = {
    findManyByLinkedPatientUser: vi.fn().mockResolvedValue([]),
    ...overrides.aiReportRepository,
  };
  const patientRepository = {
    findManyByLinkedUser: vi.fn().mockResolvedValue([
      {
        id: 'patient-1',
        fullName: 'María José García',
        updatedAt: new Date('2026-06-20'),
      },
    ]),
    findManyByOwner: vi.fn().mockResolvedValue([]),
    ...overrides.patientRepository,
  };
  const notificationDismissalRepository = {
    findDismissedIds: vi.fn().mockResolvedValue([]),
    dismiss: vi.fn().mockResolvedValue(true),
    ...overrides.notificationDismissalRepository,
  };

  return {
    service: new NotificationService(
      calendarRepository as never,
      messagesRepository as never,
      aiReportRepository as never,
      patientRepository as never,
      notificationDismissalRepository as never,
    ),
    calendarRepository,
    messagesRepository,
    aiReportRepository,
    patientRepository,
    notificationDismissalRepository,
  };
}

describe('NotificationService', () => {
  it('notifica mensajes y citas para paciente', async () => {
    const { service } = createService({
      messagesRepository: {
        findConversationsByOwner: vi.fn().mockResolvedValue([
          {
            id: 'conv-1',
            name: 'Dra. Ana Torres',
            unreadCount: 2,
            updatedAt: new Date('2026-07-01'),
          },
        ]),
      },
      calendarRepository: {
        findManyForPatient: vi.fn().mockResolvedValue([
          {
            id: 'event-1',
            date: '2026-07-10',
            time: '10:00',
            status: 'programada',
            title: 'Control ginecológico',
            updatedAt: new Date('2026-07-01'),
          },
        ]),
      },
    });

    const notifications = await service.list({
      userProfileId: 'user-1',
      roles: ['paciente'],
    });

    expect(notifications.some((item) => item.type === 'message')).toBe(true);
    expect(notifications.some((item) => item.type === 'appointment')).toBe(true);
  });

  it('filtra notificaciones descartadas', async () => {
    const { service } = createService({
      notificationDismissalRepository: {
        findDismissedIds: vi.fn().mockResolvedValue(['message-conv-1']),
      },
      messagesRepository: {
        findConversationsByOwner: vi.fn().mockResolvedValue([
          {
            id: 'conv-1',
            name: 'Dra. Ana Torres',
            unreadCount: 2,
            updatedAt: new Date('2026-07-01'),
          },
        ]),
      },
    });

    const notifications = await service.list({
      userProfileId: 'user-1',
      roles: ['paciente'],
    });

    expect(notifications.some((item) => item.id === 'message-conv-1')).toBe(false);
  });
});
