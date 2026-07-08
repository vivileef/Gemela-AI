import { supabaseAdmin, supabaseAuth } from './config/supabase';
import { RoleRepository } from './repositories/role.repository';
import { UserRepository } from './repositories/user.repository';
import { PatientRepository } from './repositories/patient.repository';
import { AiReportRepository } from './repositories/ai-report.repository';
import { AiReportVersionRepository } from './repositories/ai-report-version.repository';
import { RoleService } from './services/role.service';
import { AuthService } from './services/auth.service';
import { PatientService } from './services/patient.service';
import { createAiStrategy } from './ai/ai.factory';
import { AiService } from './ai/ai.service';
import { CalendarRepository } from './repositories/calendar.repository';
import { MessagesRepository } from './repositories/messages.repository';
import { SettingsRepository } from './repositories/settings.repository';
import { ProductivityService } from './services/productivity.service';
import { NotificationService } from './services/notification.service';
import { DoctorArchivedPatientsRepository } from './repositories/doctor-archived-patients.repository';
import { DashboardService } from './services/dashboard.service';
import { AuditLogRepository } from './repositories/audit-log.repository';
import { AuditLogService } from './services/audit-log.service';
import { NotificationDismissalRepository } from './repositories/notification-dismissal.repository';
import { AiJobService } from './services/ai-job.service';

const roleRepository = new RoleRepository(supabaseAdmin);
const userRepository = new UserRepository(supabaseAdmin);
const patientRepository = new PatientRepository(supabaseAdmin);
const aiReportRepository = new AiReportRepository(supabaseAdmin);
const aiReportVersionRepository = new AiReportVersionRepository(supabaseAdmin);
const calendarRepository = new CalendarRepository(supabaseAdmin);
const messagesRepository = new MessagesRepository(supabaseAdmin);
const settingsRepository = new SettingsRepository(supabaseAdmin);
const doctorArchivedPatientsRepository = new DoctorArchivedPatientsRepository(supabaseAdmin);
const auditLogRepository = new AuditLogRepository(supabaseAdmin);
const notificationDismissalRepository = new NotificationDismissalRepository(supabaseAdmin);
const roleService = new RoleService(roleRepository);
const auditLogService = new AuditLogService(auditLogRepository, patientRepository);
const patientService = new PatientService(
  patientRepository,
  userRepository,
  aiReportRepository,
  messagesRepository,
  doctorArchivedPatientsRepository,
  auditLogService,
);
const aiStrategy = createAiStrategy();
const aiService = new AiService(
  aiStrategy,
  aiReportRepository,
  aiReportVersionRepository,
  patientRepository,
  patientService,
);
const aiJobService = new AiJobService(aiService);

export const authService = new AuthService({
  supabaseAuth,
  supabaseAdmin,
  userRepository,
  roleService,
  patientService,
});

export const productivityService = new ProductivityService(
  calendarRepository,
  messagesRepository,
  settingsRepository,
  userRepository,
  patientRepository,
);

export const notificationService = new NotificationService(
  calendarRepository,
  messagesRepository,
  aiReportRepository,
  patientRepository,
  notificationDismissalRepository,
);

export const dashboardService = new DashboardService(
  patientRepository,
  aiReportRepository,
  doctorArchivedPatientsRepository,
);

export { roleService, aiService, aiJobService, auditLogService, patientService };
