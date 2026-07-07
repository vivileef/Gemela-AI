import { z } from 'zod';

export const historyCategorySchema = z.enum(['consulta', 'laboratorio', 'tratamiento', 'observacion']);
export const patientRiskLevelSchema = z.enum(['low', 'medium', 'high']);
export const patientStatusSchema = z.enum(['stable', 'monitoring', 'attention']);

const menstrualCycleSchema = z.object({
  regular: z.boolean(),
  lastPeriod: z.string().min(1),
  cycleLength: z.number().int().positive(),
});

export const biomarkerSchema = z.object({
  label: z.string().trim().min(1),
  value: z.string().trim().min(1),
  unit: z.string().trim().optional(),
  measuredAt: z.string().optional(),
});

export const wellnessProfileSchema = z.object({
  sleepHours: z.number().min(0).max(24).default(7),
  sleepQuality: z.enum(['poor', 'fair', 'good', 'excellent']).default('good'),
  wellbeingScore: z.number().int().min(1).max(10).default(7),
  emotionalState: z.enum(['low', 'balanced', 'elevated']).default('balanced'),
  hormonalHealth: z.string().default(''),
  preventionPlan: z.string().default(''),
  biomarkers: z.array(biomarkerSchema).default([]),
});

export const DEFAULT_WELLNESS_PROFILE = wellnessProfileSchema.parse({});

export const createPatientSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  age: z.number().int().positive(),
  weightKg: z.number().positive(),
  heightCm: z.number().positive(),
  bloodPressure: z.string().trim().min(3).max(40),
  medicalHistorySummary: z.string().trim().min(1),
  medications: z.array(z.string().trim().min(1)).default([]),
  allergies: z.array(z.string().trim().min(1)).default([]),
  menstrualCycle: menstrualCycleSchema,
  pregnancies: z.number().int().min(0),
  observations: z.string().default(''),
  contactEmail: z.union([z.string().trim().email(), z.literal('')]).optional(),
  wellnessProfile: wellnessProfileSchema.optional(),
});

export const updatePatientSchema = createPatientSchema;

export const updateSelfPatientSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  age: z.number().int().positive(),
  weightKg: z.number().positive(),
  heightCm: z.number().positive(),
  bloodPressure: z.string().trim().min(3).max(40),
  medicalHistorySummary: z.string().trim().min(1),
  medications: z.array(z.string().trim().min(1)).default([]),
  allergies: z.array(z.string().trim().min(1)).default([]),
  menstrualCycle: menstrualCycleSchema,
  pregnancies: z.number().int().min(0),
  observations: z.string().default(''),
  profileCompleted: z.boolean().optional(),
  wellnessProfile: wellnessProfileSchema.optional(),
});

export const addHistoryEntrySchema = z.object({
  date: z.string().min(1),
  category: historyCategorySchema,
  title: z.string().trim().min(1).max(120),
  notes: z.string().trim().min(1),
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type UpdateSelfPatientInput = z.infer<typeof updateSelfPatientSchema>;
export type AddHistoryEntryInput = z.infer<typeof addHistoryEntrySchema>;
export type HistoryCategory = z.infer<typeof historyCategorySchema>;
export type PatientRiskLevel = z.infer<typeof patientRiskLevelSchema>;
export type PatientStatus = z.infer<typeof patientStatusSchema>;

export interface PatientMenstrualCycleDto {
  regular: boolean;
  lastPeriod: string;
  cycleLength: number;
}

export interface PatientBiomarkerDto {
  label: string;
  value: string;
  unit?: string;
  measuredAt?: string;
}

export interface PatientWellnessProfileDto {
  sleepHours: number;
  sleepQuality: 'poor' | 'fair' | 'good' | 'excellent';
  wellbeingScore: number;
  emotionalState: 'low' | 'balanced' | 'elevated';
  hormonalHealth: string;
  preventionPlan: string;
  biomarkers: PatientBiomarkerDto[];
}

export interface MedicalHistoryEntryDto {
  id: string;
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

export const updateConsentSchema = z.object({
  accepted: z.boolean(),
});

export type UpdateConsentInput = z.infer<typeof updateConsentSchema>;

export const recordExportFormatSchema = z.enum(['json', 'pdf', 'xlsx']);
export type RecordExportFormat = z.infer<typeof recordExportFormatSchema>;

export const wellnessLogSchema = z.object({
  recordedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  sleepHours: z.number().min(0).max(24),
  sleepQuality: z.enum(['poor', 'fair', 'good', 'excellent']),
  wellbeingScore: z.number().int().min(1).max(10),
  emotionalState: z.enum(['low', 'balanced', 'elevated']),
  cycleDay: z.number().int().min(1).max(45).optional().nullable(),
  cycleSymptoms: z.string().optional().default(''),
  stressLevel: z.number().int().min(1).max(10).optional().nullable(),
  notes: z.string().optional().default(''),
});

export const listWellnessLogsQuerySchema = z.object({
  days: z.coerce.number().int().min(7).max(90).optional().default(30),
});

export type CreateWellnessLogInput = z.infer<typeof wellnessLogSchema>;
export type ListWellnessLogsQuery = z.infer<typeof listWellnessLogsQuerySchema>;

export interface WellnessLogDto {
  id: string;
  recordedAt: string;
  sleepHours: number;
  sleepQuality: 'poor' | 'fair' | 'good' | 'excellent';
  wellbeingScore: number;
  emotionalState: 'low' | 'balanced' | 'elevated';
  cycleDay: number | null;
  cycleSymptoms: string;
  stressLevel: number | null;
  notes: string;
  createdAt: string;
}

export const CURRENT_CONSENT_VERSION = '1.0';

export interface CareTeamMemberDto {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
}

export type CareLinkStatus = 'pending' | 'active' | 'archived' | 'self';

export interface PatientDto {
  id: string;
  fullName: string;
  age: number;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bloodPressure: string;
  medicalHistorySummary: string;
  medications: string[];
  allergies: string[];
  menstrualCycle: PatientMenstrualCycleDto;
  pregnancies: number;
  observations: string;
  contactEmail?: string | null;
  profileCompleted: boolean;
  riskLevel: PatientRiskLevel;
  status: PatientStatus;
  history: MedicalHistoryEntryDto[];
  wellnessProfile: PatientWellnessProfileDto;
  careLinkStatus: CareLinkStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PatientSelfProfileDto extends PatientDto {
  careTeam: CareTeamMemberDto | null;
  healthDataConsent: boolean;
  healthDataConsentAt: string | null;
  healthDataConsentVersion: string;
}

export interface TwinIndicatorDto {
  label: string;
  value: string;
  note: string;
  trend: 'up' | 'down' | 'stable';
}

export interface TwinEvolutionPointDto {
  month: string;
  score: number;
}

export interface DigitalTwinSummaryDto {
  patientId: string;
  patientName: string;
  healthScore: number;
  state: string;
  riskLevel: PatientRiskLevel;
  indicators: TwinIndicatorDto[];
  evolution: TwinEvolutionPointDto[];
  risks: string[];
  recommendations: string[];
  warning: string;
}
