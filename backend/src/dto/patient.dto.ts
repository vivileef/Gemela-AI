import { z } from 'zod';

export const historyCategorySchema = z.enum(['consulta', 'laboratorio', 'tratamiento', 'observacion']);
export const patientRiskLevelSchema = z.enum(['low', 'medium', 'high']);
export const patientStatusSchema = z.enum(['stable', 'monitoring', 'attention']);

const menstrualCycleSchema = z.object({
  regular: z.boolean(),
  lastPeriod: z.string().min(1),
  cycleLength: z.number().int().positive(),
});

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

export const CURRENT_CONSENT_VERSION = '1.0';

export interface CareTeamMemberDto {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
}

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
