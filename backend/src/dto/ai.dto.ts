import { z } from 'zod';
import { wellnessProfileSchema } from './patient.dto';

const menstrualCycleSchema = z.object({
  regular: z.boolean(),
  lastPeriod: z.string().min(1),
  cycleLength: z.number().int().positive(),
});

const wellnessLogAiSchema = z.object({
  recordedAt: z.string(),
  sleepHours: z.number(),
  sleepQuality: z.enum(['poor', 'fair', 'good', 'excellent']),
  wellbeingScore: z.number().int().min(1).max(10),
  emotionalState: z.enum(['low', 'balanced', 'elevated']),
  stressLevel: z.number().int().min(1).max(10).nullable().optional(),
  cycleDay: z.number().int().nullable().optional(),
  cycleSymptoms: z.string().optional().default(''),
});

const patientInputSchema = z.object({
  id: z.string().uuid().optional(),
  fullName: z.string().min(3).max(120),
  age: z.number().int().positive(),
  weightKg: z.number().positive(),
  heightCm: z.number().positive(),
  bmi: z.number().positive().optional(),
  bloodPressure: z.string().min(3).max(40),
  medicalHistorySummary: z.string().min(1),
  medications: z.array(z.string().min(1)).default([]),
  allergies: z.array(z.string().min(1)).default([]),
  menstrualCycle: menstrualCycleSchema,
  pregnancies: z.number().int().min(0),
  observations: z.string().default(''),
  wellnessProfile: wellnessProfileSchema.optional(),
  wellnessLogs: z.array(wellnessLogAiSchema).optional(),
});

export const aiAnalyzeSchema = z
  .object({
    patientId: z.string().uuid().optional(),
    patient: patientInputSchema.optional(),
  })
  .refine((data) => Boolean(data.patientId ?? data.patient?.id), {
    message: 'Debes indicar un paciente registrado mediante patientId.',
  });

export type AiAnalyzeInput = z.infer<typeof aiAnalyzeSchema>;
export type PatientAiInput = z.infer<typeof patientInputSchema>;

export interface AiAnalysisResultDto {
  summary: string;
  riskFactors: string[];
  recommendations: string[];
  healthScore: number;
  disclaimer: string;
  provider: 'openai' | 'gemini';
}

export interface AiReportDto extends AiAnalysisResultDto {
  id: string;
  patientId: string;
  patientName: string;
  createdAt: string;
  versionCount?: number;
  isOwnedByCurrentUser?: boolean;
}

export interface AiReportVersionDto {
  id: string;
  reportId: string;
  versionNumber: number;
  patientId: string;
  patientName: string;
  summary: string;
  riskFactors: string[];
  recommendations: string[];
  healthScore: number;
  disclaimer: string;
  provider: 'openai' | 'gemini';
  archivedAt: string;
}

export const reportExportFormatSchema = z.enum(['pdf', 'xlsx', 'docx']);
export type ReportExportFormat = z.infer<typeof reportExportFormatSchema>;