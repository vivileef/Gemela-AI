import { z } from 'zod';

export const aiJobModeSchema = z.enum(['analyze', 'regenerate']);
export const aiJobStatusSchema = z.enum(['queued', 'running', 'completed', 'failed']);
export const aiJobStageSchema = z.enum([
  'queued',
  'loading_patient',
  'analyzing',
  'saving_report',
  'completed',
  'failed',
]);

export type AiJobMode = z.infer<typeof aiJobModeSchema>;
export type AiJobStatus = z.infer<typeof aiJobStatusSchema>;
export type AiJobStage = z.infer<typeof aiJobStageSchema>;

export const createAiJobSchema = z
  .object({
    patientId: z.string().uuid().optional(),
    patient: z
      .object({
        id: z.string().uuid().optional(),
      })
      .passthrough()
      .optional(),
    mode: aiJobModeSchema.default('analyze'),
  })
  .refine((data) => Boolean(data.patientId ?? data.patient?.id), {
    message: 'Debes indicar un paciente registrado mediante patientId.',
  });

export type CreateAiJobInput = z.infer<typeof createAiJobSchema>;

export interface AiJobDto {
  id: string;
  patientId: string;
  mode: AiJobMode;
  status: AiJobStatus;
  progress: number;
  stage: AiJobStage;
  reportId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type AiJobProgressCallback = (update: { stage: AiJobStage; progress: number }) => void;
