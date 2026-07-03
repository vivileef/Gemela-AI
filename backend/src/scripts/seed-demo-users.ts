import type { RoleCode } from '../dto/auth.dto';
import { prisma } from '../config/prisma';
import { supabaseAdmin } from '../config/supabase';
import { RoleRepository } from '../repositories/role.repository';
import { UserRepository } from '../repositories/user.repository';
import { RoleService } from '../services/role.service';

interface DemoUser {
  email: string;
  password: string;
  fullName: string;
  role: RoleCode;
}

const demoUsers: DemoUser[] = [
  {
    email: 'ana.torres@gemela.ai',
    password: 'demo1234',
    fullName: 'Dra. Ana Torres',
    role: 'medico',
  },
  {
    email: 'maria.garcia@gemela.ai',
    password: 'paciente1234',
    fullName: 'María José García',
    role: 'paciente',
  },
  {
    email: 'admin@gemela.ai',
    password: 'admin1234',
    fullName: 'Administrador',
    role: 'admin',
  },
];

async function findSupabaseUserIdByEmail(email: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });

  if (error) {
    throw error;
  }

  const match = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
  return match?.id ?? null;
}

async function ensureDemoUser(
  user: DemoUser,
  roleService: RoleService,
  userRepository: UserRepository,
): Promise<void> {
  const role = await roleService.getRoleByCode(user.role);
  let supabaseUserId = await findSupabaseUserIdByEmail(user.email);

  if (!supabaseUserId) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: {
        full_name: user.fullName,
        role: user.role,
      },
    });

    if (error || !data.user) {
      throw new Error(`No fue posible crear ${user.email}: ${error?.message ?? 'error desconocido'}`);
    }

    supabaseUserId = data.user.id;
    console.log(`Created Supabase user: ${user.email}`);
  } else {
    console.log(`Supabase user already exists: ${user.email}`);
  }

  const existingProfile = await userRepository.findBySupabaseUserId(supabaseUserId);

  if (!existingProfile) {
    const profile = await userRepository.createProfile({
      supabaseUserId,
      email: user.email,
      fullName: user.fullName,
    });

    await userRepository.assignRole(profile.id, role.id);
    console.log(`Created app profile: ${user.email}`);
    return;
  }

  await userRepository.assignRole(existingProfile.id, role.id);
  console.log(`Ensured role for: ${user.email}`);
}

async function main(): Promise<void> {
  const roleRepository = new RoleRepository(prisma);
  const userRepository = new UserRepository(prisma);
  const roleService = new RoleService(roleRepository);

  await roleService.ensureDefaultRoles();

  for (const user of demoUsers) {
    await ensureDemoUser(user, roleService, userRepository);
  }

  console.log('Demo users ready.');
}

void main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
