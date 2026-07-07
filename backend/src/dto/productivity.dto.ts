import { z } from 'zod';

export const eventStatusSchema = z.enum(['programada', 'realizada', 'pendiente']);
export const conversationRoleSchema = z.enum(['medico', 'paciente', 'sistema']);
export const accentSchema = z.enum(['purple', 'violet']);
export const themeSchema = z.enum(['light', 'dark']);
export const languageSchema = z.enum(['es', 'en']);

export const createCalendarEventSchema = z.object({
  patientId: z.string().uuid().optional(),
  patientName: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  date: z.string().min(1),
  time: z.string().trim().min(1).max(10),
  location: z.string().trim().min(1).max(160),
  status: eventStatusSchema.default('programada'),
  notes: z.string().default(''),
});

export const updateCalendarEventStatusSchema = z.object({
  status: eventStatusSchema,
});

export const updateCalendarEventSchema = createCalendarEventSchema;

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

export const updateSettingsSchema = z.object({
  displayName: z.string().trim().min(1).max(120),
  roleLabel: z.string().trim().min(1).max(60),
  email: z.string().trim().email(),
  notifications: z.boolean(),
  emailUpdates: z.boolean(),
  compactMode: z.boolean(),
  accent: accentSchema,
  theme: themeSchema,
  language: languageSchema,
});

export type CreateCalendarEventInput = z.infer<typeof createCalendarEventSchema>;
export type UpdateCalendarEventStatusInput = z.infer<typeof updateCalendarEventStatusSchema>;
export type UpdateCalendarEventInput = z.infer<typeof updateCalendarEventSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

export interface CalendarEventDto {
  id: string;
  patientId: string | null;
  patientName: string;
  title: string;
  date: string;
  time: string;
  location: string;
  status: z.infer<typeof eventStatusSchema>;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDto {
  id: string;
  name: string;
  role: z.infer<typeof conversationRoleSchema>;
  unread: number;
  threadId: string;
  peerUserProfileId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageDto {
  id: string;
  conversationId: string;
  sender: z.infer<typeof conversationRoleSchema>;
  content: string;
  createdAt: string;
}

export interface UserSettingsDto {
  displayName: string;
  roleLabel: string;
  email: string;
  notifications: boolean;
  emailUpdates: boolean;
  compactMode: boolean;
  accent: z.infer<typeof accentSchema>;
  theme: z.infer<typeof themeSchema>;
  language: z.infer<typeof languageSchema>;
}
