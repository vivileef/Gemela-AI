import { supabaseAdmin, supabaseAuth } from './config/supabase';
import { RoleRepository } from './repositories/role.repository';
import { UserRepository } from './repositories/user.repository';
import { PatientRepository } from './repositories/patient.repository';
import { AiReportRepository } from './repositories/ai-report.repository';
import { RoleService } from './services/role.service';
import { AuthService } from './services/auth.service';
import { PatientService } from './services/patient.service';
import { createAiStrategy } from './ai/ai.factory';
import { AiService } from './ai/ai.service';

const roleRepository = new RoleRepository(supabaseAdmin);
const userRepository = new UserRepository(supabaseAdmin);
const patientRepository = new PatientRepository(supabaseAdmin);
const aiReportRepository = new AiReportRepository(supabaseAdmin);
const roleService = new RoleService(roleRepository);
const patientService = new PatientService(patientRepository);
const aiStrategy = createAiStrategy();
const aiService = new AiService(aiStrategy, aiReportRepository, patientService);

export const authService = new AuthService({
  supabaseAuth,
  supabaseAdmin,
  userRepository,
  roleService,
});

export { roleService, aiService, patientService };