import { supabaseAdmin, supabaseAuth } from './config/supabase';
import { prisma } from './config/prisma';
import { RoleRepository } from './repositories/role.repository';
import { UserRepository } from './repositories/user.repository';
import { AiReportRepository } from './repositories/ai-report.repository';
import { RoleService } from './services/role.service';
import { AuthService } from './services/auth.service';
import { createAiStrategy } from './ai/ai.factory';
import { AiService } from './ai/ai.service';

const roleRepository = new RoleRepository(prisma);
const userRepository = new UserRepository(prisma);
const aiReportRepository = new AiReportRepository(prisma);
const roleService = new RoleService(roleRepository);
const aiStrategy = createAiStrategy();
const aiService = new AiService(aiStrategy, aiReportRepository);

export const authService = new AuthService({
  supabaseAuth,
  supabaseAdmin,
  userRepository,
  roleService,
});

export { prisma, roleService, aiService };