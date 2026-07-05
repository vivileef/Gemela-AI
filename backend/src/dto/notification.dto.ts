import { z } from 'zod';

export const notificationTypeSchema = z.enum(['message', 'report', 'appointment', 'risk']);

export type NotificationType = z.infer<typeof notificationTypeSchema>;

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  createdAt: string;
}
