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

export const dismissNotificationsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
});

export type DismissNotificationsInput = z.infer<typeof dismissNotificationsSchema>;
