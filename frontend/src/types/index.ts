export type UserRole = 'admin' | 'medico' | 'paciente';

export interface RoleDto {
  id: string;
  code: UserRole;
  name: string;
}

export interface AuthUserDto {
  id: string;
  supabaseUserId: string;
  email: string;
  fullName: string;
  roles: RoleDto[];
  primaryRole: RoleDto | null;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  roles: UserRole[];
  avatar?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterCredentials {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface AuthResponse {
  user: User;
  token: string | null;
  refreshToken: string | null;
  emailConfirmationRequired?: boolean;
}

export interface DashboardStats {
  patients: { total: number; change: number };
  risks: { total: number; change: number };
  consultations: { total: number; change: number };
  reports: { total: number; change: number };
}

export interface RiskSummaryItem {
  name: string;
  value: number;
  color: string;
}

export interface PatientEvolutionPoint {
  month: string;
  patients: number;
}

export interface RecentActivity {
  id: string;
  patientName: string;
  activity: string;
  date: string;
  status: 'completed' | 'pending' | 'in_progress';
}

export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

export type PatientRiskLevel = 'low' | 'medium' | 'high';
export type PatientStatus = 'stable' | 'monitoring' | 'attention';
export type HistoryCategory = 'consulta' | 'laboratorio' | 'tratamiento' | 'observacion';
export type TwinTrend = 'up' | 'down' | 'stable';

export interface MedicalHistoryEntry {
  id: string;
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

export interface PatientMenstrualCycle {
  regular: boolean;
  lastPeriod: string;
  cycleLength: number;
}

export interface PatientBiomarker {
  label: string;
  value: string;
  unit?: string;
  measuredAt?: string;
}

export type SleepQuality = 'poor' | 'fair' | 'good' | 'excellent';
export type EmotionalState = 'low' | 'balanced' | 'elevated';

export interface PatientWellnessProfile {
  sleepHours: number;
  sleepQuality: SleepQuality;
  wellbeingScore: number;
  emotionalState: EmotionalState;
  hormonalHealth: string;
  preventionPlan: string;
  biomarkers: PatientBiomarker[];
}

export interface WellnessLog {
  id: string;
  recordedAt: string;
  sleepHours: number;
  sleepQuality: SleepQuality;
  wellbeingScore: number;
  emotionalState: EmotionalState;
  cycleDay: number | null;
  cycleSymptoms: string;
  stressLevel: number | null;
  notes: string;
  createdAt: string;
}

export const DEFAULT_WELLNESS_PROFILE: PatientWellnessProfile = {
  sleepHours: 7,
  sleepQuality: 'good',
  wellbeingScore: 7,
  emotionalState: 'balanced',
  hormonalHealth: '',
  preventionPlan: '',
  biomarkers: [],
};

export interface CareTeamMember {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
}

export type CareLinkStatus = 'pending' | 'active' | 'archived' | 'self';

export interface Patient {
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
  menstrualCycle: PatientMenstrualCycle;
  pregnancies: number;
  observations: string;
  contactEmail?: string | null;
  profileCompleted: boolean;
  riskLevel: PatientRiskLevel;
  status: PatientStatus;
  history: MedicalHistoryEntry[];
  wellnessProfile: PatientWellnessProfile;
  careLinkStatus?: CareLinkStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PatientSelfProfile extends Patient {
  careTeam: CareTeamMember | null;
  healthDataConsent: boolean;
  healthDataConsentAt: string | null;
  healthDataConsentVersion: string;
}

export interface TwinIndicator {
  label: string;
  value: string;
  note: string;
  trend: TwinTrend;
}

export interface TwinEvolutionPoint {
  month: string;
  score: number;
}

export interface DigitalTwinSummary {
  patientId: string;
  patientName: string;
  healthScore: number;
  state: string;
  riskLevel: PatientRiskLevel;
  indicators: TwinIndicator[];
  evolution: TwinEvolutionPoint[];
  risks: string[];
  recommendations: string[];
  warning: string;
}

export interface AiReport {
  id: string;
  patientId: string;
  patientName: string;
  summary: string;
  riskFactors: string[];
  recommendations: string[];
  healthScore: number;
  disclaimer: string;
  provider: 'openai' | 'gemini';
  createdAt: string;
  versionCount?: number;
  isOwnedByCurrentUser?: boolean;
}

export interface AiReportVersion {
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

export interface AiAnalysisInput {
  patient: Patient;
}

export type ReportCategory = 'seguimiento' | 'consulta' | 'laboratorio' | 'observacion';
export type EventStatus = 'programada' | 'realizada' | 'pendiente';
export type ConversationRole = 'medico' | 'paciente' | 'sistema';
export type AppTheme = 'light' | 'dark';
export type AppLanguage = 'es' | 'en';

export interface ManualReport {
  id: string;
  patientName: string;
  title: string;
  category: ReportCategory;
  summary: string;
  risks: string[];
  recommendations: string[];
  score: number;
  createdAt: string;
  createdByRole: UserRole;
}

export interface CalendarEvent {
  id: string;
  title: string;
  patientName: string;
  date: string;
  time: string;
  location: string;
  status: EventStatus;
  notes: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: ConversationRole;
  content: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  name: string;
  role: ConversationRole;
  unread: number;
}

export interface UserSettings {
  displayName: string;
  roleLabel: string;
  email: string;
  notifications: boolean;
  emailUpdates: boolean;
  compactMode: boolean;
  accent: 'purple' | 'violet';
  theme: AppTheme;
  language: AppLanguage;
}
