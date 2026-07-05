import type { RoleCode } from '../dto/auth.dto';

export interface RoleRecord {
  id: string;
  code: RoleCode;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRoleRecord {
  id: string;
  roleId: string;
  assignedAt: Date;
  role: RoleRecord;
}

export interface UserProfileRecord {
  id: string;
  supabaseUserId: string;
  email: string;
  fullName: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfileWithRoles extends UserProfileRecord {
  roles: UserRoleRecord[];
}

export interface AiReportRecord {
  id: string;
  userProfileId: string;
  patientId: string;
  patientName: string;
  provider: string;
  summary: string;
  riskFactors: unknown;
  recommendations: unknown;
  disclaimer: string;
  healthScore: number;
  patientSnapshot: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export interface AiReportVersionRecord {
  id: string;
  reportId: string;
  versionNumber: number;
  patientId: string;
  patientName: string;
  provider: string;
  summary: string;
  riskFactors: unknown;
  recommendations: unknown;
  disclaimer: string;
  healthScore: number;
  patientSnapshot: unknown;
  archivedAt: Date;
}

export interface MedicalHistoryRecord {
  id: string;
  patientId: string;
  date: string;
  category: string;
  title: string;
  notes: string;
  createdAt: Date;
}

export interface WellnessProfileRecord {
  sleepHours: number;
  sleepQuality: 'poor' | 'fair' | 'good' | 'excellent';
  wellbeingScore: number;
  emotionalState: 'low' | 'balanced' | 'elevated';
  hormonalHealth: string;
  preventionPlan: string;
  biomarkers: {
    label: string;
    value: string;
    unit?: string;
    measuredAt?: string;
  }[];
}

export interface WellnessLogRecord {
  id: string;
  patientId: string;
  recordedAt: string;
  sleepHours: number;
  sleepQuality: 'poor' | 'fair' | 'good' | 'excellent';
  wellbeingScore: number;
  emotionalState: 'low' | 'balanced' | 'elevated';
  cycleDay: number | null;
  cycleSymptoms: string;
  stressLevel: number | null;
  notes: string;
  createdAt: Date;
}

export interface PatientRecord {
  id: string;
  ownerUserProfileId: string;
  linkedUserProfileId: string | null;
  contactEmail: string | null;
  fullName: string;
  age: number;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bloodPressure: string;
  medicalHistorySummary: string;
  medications: string[];
  allergies: string[];
  menstrualCycle: {
    regular: boolean;
    lastPeriod: string;
    cycleLength: number;
  };
  pregnancies: number;
  observations: string;
  profileCompleted: boolean;
  healthDataConsent: boolean;
  healthDataConsentAt: Date | null;
  healthDataConsentVersion: string;
  wellnessProfile: WellnessProfileRecord;
  riskLevel: 'low' | 'medium' | 'high';
  status: 'stable' | 'monitoring' | 'attention';
  history: MedicalHistoryRecord[];
  createdAt: Date;
  updatedAt: Date;
}
