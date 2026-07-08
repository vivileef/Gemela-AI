import { z } from 'zod';

export const recordAccessActionSchema = z.enum([
  'view',
  'self_view',
  'export',
  'twin_summary',
  'wellness_logs',
  'analysis_prep',
]);

export type RecordAccessAction = z.infer<typeof recordAccessActionSchema>;

export interface RecordAccessLogDto {
  id: string;
  actorUserProfileId: string;
  patientId: string;
  action: RecordAccessAction;
  resource: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export const listAuditLogsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;
