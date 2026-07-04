import type { RoleCode } from '../dto/auth.dto';
import { supabaseAdmin } from '../config/supabase';
import { RoleRepository } from '../repositories/role.repository';
import { UserRepository } from '../repositories/user.repository';
import { PatientRepository } from '../repositories/patient.repository';
import { RoleService } from '../services/role.service';
import { PatientService } from '../services/patient.service';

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

const demoPatients = [
  {
    fullName: 'Ana Torres',
    age: 34,
    weightKg: 68,
    heightCm: 164,
    bloodPressure: '118/76 mmHg',
    medicalHistorySummary: 'Antecedente de migraña ocasional y seguimiento ginecológico anual.',
    medications: ['Vitamina D', 'Magnesio'],
    allergies: ['Penicilina'],
    menstrualCycle: {
      regular: true,
      lastPeriod: '2026-06-12',
      cycleLength: 28,
    },
    pregnancies: 1,
    observations: 'Mantener hábitos de sueño y control de estrés.',
    history: [
      {
        date: '2026-06-08',
        category: 'consulta' as const,
        title: 'Control preventivo',
        notes: 'Sin hallazgos relevantes. Se recomienda seguimiento anual.',
      },
    ],
  },
  {
    fullName: 'Laura Méndez',
    age: 41,
    weightKg: 82,
    heightCm: 160,
    bloodPressure: '132/84 mmHg',
    medicalHistorySummary: 'Control de peso, ciclos irregulares y antecedente de anemia leve.',
    medications: ['Hierro'],
    allergies: ['Ninguna conocida'],
    menstrualCycle: {
      regular: false,
      lastPeriod: '2026-05-28',
      cycleLength: 31,
    },
    pregnancies: 2,
    observations: 'Vigilar cambios en el ciclo y reforzar actividad física.',
    history: [
      {
        date: '2026-06-01',
        category: 'laboratorio' as const,
        title: 'Hemoglobina control',
        notes: 'Parámetros estables respecto al control previo.',
      },
    ],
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

async function ensureDemoPatients(patientService: PatientService, medicoEmail: string, userRepository: UserRepository): Promise<void> {
  const medicoSupabaseId = await findSupabaseUserIdByEmail(medicoEmail);

  if (!medicoSupabaseId) {
    console.warn(`Skipping demo patients: medico ${medicoEmail} not found.`);
    return;
  }

  const medicoProfile = await userRepository.findBySupabaseUserId(medicoSupabaseId);

  if (!medicoProfile) {
    console.warn(`Skipping demo patients: profile for ${medicoEmail} not found.`);
    return;
  }

  const context = { userProfileId: medicoProfile.id, roles: ['medico'] };
  const existingPatients = await patientService.listPatients(context);

  if (existingPatients.length >= demoPatients.length) {
    console.log('Demo patients already exist.');
    return;
  }

  for (const demoPatient of demoPatients) {
    const alreadyExists = existingPatients.some((patient) => patient.fullName === demoPatient.fullName);

    if (alreadyExists) {
      console.log(`Demo patient already exists: ${demoPatient.fullName}`);
      continue;
    }

    const { history, ...patientInput } = demoPatient;
    const patient = await patientService.createPatient(context, patientInput);

    for (const entry of history) {
      await patientService.addHistoryEntry(context, patient.id, entry);
    }

    console.log(`Created demo patient: ${demoPatient.fullName}`);
  }
}

async function main(): Promise<void> {
  const roleRepository = new RoleRepository(supabaseAdmin);
  const userRepository = new UserRepository(supabaseAdmin);
  const patientRepository = new PatientRepository(supabaseAdmin);
  const roleService = new RoleService(roleRepository);
  const patientService = new PatientService(patientRepository);

  await roleService.ensureDefaultRoles();

  for (const user of demoUsers) {
    await ensureDemoUser(user, roleService, userRepository);
  }

  await ensureDemoPatients(patientService, 'ana.torres@gemela.ai', userRepository);

  console.log('Demo users and patients ready.');
}

void main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  });
