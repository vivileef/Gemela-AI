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

const roleRepository = new RoleRepository(supabaseAdmin);
const userRepository = new UserRepository(supabaseAdmin);
const patientRepository = new PatientRepository(supabaseAdmin);
const aiReportRepository = new AiReportRepository(supabaseAdmin);
const aiReportVersionRepository = new AiReportVersionRepository(supabaseAdmin);
const calendarRepository = new CalendarRepository(supabaseAdmin);
const messagesRepository = new MessagesRepository(supabaseAdmin);
const settingsRepository = new SettingsRepository(supabaseAdmin);
const doctorArchivedPatientsRepository = new DoctorArchivedPatientsRepository(supabaseAdmin);
const roleService = new RoleService(roleRepository);
const patientService = new PatientService(
  patientRepository,
  userRepository,
  aiReportRepository,
  messagesRepository,
  doctorArchivedPatientsRepository,
);
const aiStrategy = createAiStrategy();
const aiService = new AiService(
  aiStrategy,
  aiReportRepository,
  aiReportVersionRepository,
  patientRepository,
  patientService,
);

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
);

export const dashboardService = new DashboardService(
  patientRepository,
  aiReportRepository,
  doctorArchivedPatientsRepository,
);

export { roleService, aiService, patientService };