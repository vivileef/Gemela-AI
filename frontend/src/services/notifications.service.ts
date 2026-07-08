import { apiFetch, ApiError } from '@/lib/api';
import { getAuthToken, mapServiceError } from '@/services/service.utils';

export type NotificationType = 'message' | 'report' | 'appointment' | 'risk';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  createdAt: string;
}

export class NotificationsServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotificationsServiceError';
  }
}

export class NotificationsService {
  async list(): Promise<AppNotification[]> {
    const token = getAuthToken();

    if (!token) {
      return [];
    }

    try {
      return await apiFetch<AppNotification[]>('/api/notifications', { token });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw new NotificationsServiceError('Tu sesión expiró. Vuelve a iniciar sesión.');
      }

      mapServiceError(error, 'No fue posible cargar las notificaciones.', NotificationsServiceError);
    }
  }

  async dismiss(ids: string[]): Promise<void> {
    const token = getAuthToken();

    if (!token || !ids.length) {
      return;
    }

    try {
      await apiFetch<void>('/api/notifications/dismiss', {
        method: 'POST',
        token,
        body: { ids },
      });
    } catch (error) {
      mapServiceError(error, 'No fue posible descartar las notificaciones.', NotificationsServiceError);
    }
  }
}

export const notificationsService = new NotificationsService();
