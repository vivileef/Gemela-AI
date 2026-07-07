import type { RoleCode } from '../dto/auth.dto';
import type { PatientWellnessProfileDto } from '../dto/patient.dto';
import { supabaseAdmin } from '../config/supabase';
import { RoleRepository } from '../repositories/role.repository';
import { UserRepository } from '../repositories/user.repository';
import { PatientRepository } from '../repositories/patient.repository';
import { RoleService } from '../services/role.service';
import { PatientService } from '../services/patient.service';
import { CalendarRepository } from '../repositories/calendar.repository';
import { MessagesRepository } from '../repositories/messages.repository';
import { AiReportRepository } from '../repositories/ai-report.repository';
import { SettingsRepository } from '../repositories/settings.repository';
import { DoctorArchivedPatientsRepository } from '../repositories/doctor-archived-patients.repository';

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

const mariaWellnessProfile: PatientWellnessProfileDto = {
  sleepHours: 7.5,
  sleepQuality: 'good',
  wellbeingScore: 8,
  emotionalState: 'balanced',
  hormonalHealth: 'Ciclo regular, sin síntomas premenstruales severos.',
  preventionPlan: 'Control ginecológico anual, autocuidado y seguimiento del ciclo.',
  biomarkers: [
    { label: 'Vitamina D', value: '32', unit: 'ng/mL', measuredAt: '2026-06-01' },
    { label: 'Hierro sérico', value: '85', unit: 'µg/dL', measuredAt: '2026-06-01' },
  ],
};

const demoPatients = [
  {
    fullName: 'María José García',
    contactEmail: 'maria.garcia@gemela.ai',
    age: 29,
    weightKg: 63,
    heightCm: 162,
    bloodPressure: '116/74 mmHg',
    medicalHistorySummary: 'Seguimiento ginecológico y control de ciclo menstrual.',
    medications: ['Ácido fólico'],
    allergies: ['Ninguna conocida'],
    menstrualCycle: {
      regular: true,
      lastPeriod: '2026-06-18',
      cycleLength: 29,
    },
    pregnancies: 0,
    observations: 'Paciente vinculada a cuenta de acceso maria.garcia@gemela.ai.',
    wellnessProfile: mariaWellnessProfile,
    history: [
      {
        date: '2026-06-20',
        category: 'consulta' as const,
        title: 'Control de bienestar',
        notes: 'Estado general favorable. Continuar seguimiento mensual.',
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

async function ensureDemoPatients(
  patientService: PatientService,
  patientRepository: PatientRepository,
  medicoEmail: string,
  userRepository: UserRepository,
): Promise<void> {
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

  for (const demoPatient of demoPatients) {
    const medicoPatient = await patientRepository.findManyByOwner(medicoProfile.id).then((rows) =>
      rows.find((patient) => patient.fullName === demoPatient.fullName),
    );

    if (medicoPatient) {
      await patientRepository.update(medicoPatient.id, {
        fullName: demoPatient.fullName,
        age: demoPatient.age,
        weightKg: demoPatient.weightKg,
        heightCm: demoPatient.heightCm,
        bloodPressure: demoPatient.bloodPressure,
        medicalHistorySummary: demoPatient.medicalHistorySummary,
        medications: demoPatient.medications,
        allergies: demoPatient.allergies,
        menstrualCycle: demoPatient.menstrualCycle,
        pregnancies: demoPatient.pregnancies,
        observations: demoPatient.observations,
        contactEmail: demoPatient.contactEmail,
        bmi: medicoPatient.bmi,
        riskLevel: medicoPatient.riskLevel,
        status: medicoPatient.status,
        wellnessProfile: demoPatient.wellnessProfile,
        profileCompleted: true,
      });
      continue;
    }

    const { history, ...patientInput } = demoPatient;
    const patient = await patientService.createPatient(context, patientInput);

    for (const entry of history) {
      await patientService.addHistoryEntry(context, patient.id, entry);
    }

    console.log(`Created demo patient: ${demoPatient.fullName}`);
  }

  await linkDemoPatientAccounts(patientService, userRepository);

  const ownedPatients = await patientRepository.findManyByOwner(medicoProfile.id);
  const mariaPatient = ownedPatients.find((patient) => patient.fullName === 'María José García');

  if (mariaPatient) {
    await seedMariaWellnessLogs(patientRepository, mariaPatient.id, demoPatients[0].menstrualCycle);
  }

  for (const patient of ownedPatients) {
    if (patient.fullName !== 'María José García') {
      await patientRepository.delete(patient.id);
      console.log(`Removed extra demo patient: ${patient.fullName}`);
    }
  }
}

async function seedMariaWellnessLogs(
  patientRepository: PatientRepository,
  patientId: string,
  menstrualCycle: { lastPeriod: string; cycleLength: number },
): Promise<void> {
  const existing = await patientRepository.findWellnessLogsByPatientId(patientId, 30);

  if (existing.length >= 14) {
    return;
  }

  const lastPeriod = new Date(`${menstrualCycle.lastPeriod}T12:00:00`);
  const demoPattern = [
    { sleepHours: 7.5, sleepQuality: 'good' as const, wellbeingScore: 8, emotionalState: 'balanced' as const, stressLevel: 4, cycleSymptoms: '' },
    { sleepHours: 6.5, sleepQuality: 'fair' as const, wellbeingScore: 6, emotionalState: 'low' as const, stressLevel: 6, cycleSymptoms: 'fatiga' },
    { sleepHours: 7, sleepQuality: 'good' as const, wellbeingScore: 7, emotionalState: 'balanced' as const, stressLevel: 5, cycleSymptoms: '' },
    { sleepHours: 8, sleepQuality: 'excellent' as const, wellbeingScore: 9, emotionalState: 'elevated' as const, stressLevel: 3, cycleSymptoms: '' },
    { sleepHours: 7.2, sleepQuality: 'good' as const, wellbeingScore: 7, emotionalState: 'balanced' as const, stressLevel: 4, cycleSymptoms: 'hinchazón leve' },
    { sleepHours: 6.8, sleepQuality: 'fair' as const, wellbeingScore: 6, emotionalState: 'balanced' as const, stressLevel: 5, cycleSymptoms: '' },
    { sleepHours: 7.4, sleepQuality: 'good' as const, wellbeingScore: 8, emotionalState: 'balanced' as const, stressLevel: 4, cycleSymptoms: '' },
    { sleepHours: 5.5, sleepQuality: 'poor' as const, wellbeingScore: 5, emotionalState: 'low' as const, stressLevel: 7, cycleSymptoms: 'cólicos leves' },
    { sleepHours: 7, sleepQuality: 'good' as const, wellbeingScore: 7, emotionalState: 'balanced' as const, stressLevel: 4, cycleSymptoms: '' },
    { sleepHours: 7.8, sleepQuality: 'good' as const, wellbeingScore: 8, emotionalState: 'balanced' as const, stressLevel: 3, cycleSymptoms: '' },
    { sleepHours: 7.1, sleepQuality: 'good' as const, wellbeingScore: 7, emotionalState: 'balanced' as const, stressLevel: 5, cycleSymptoms: '' },
    { sleepHours: 6.9, sleepQuality: 'fair' as const, wellbeingScore: 6, emotionalState: 'low' as const, stressLevel: 6, cycleSymptoms: 'irritabilidad' },
    { sleepHours: 7.6, sleepQuality: 'good' as const, wellbeingScore: 8, emotionalState: 'balanced' as const, stressLevel: 4, cycleSymptoms: '' },
    { sleepHours: 7.5, sleepQuality: 'good' as const, wellbeingScore: 8, emotionalState: 'balanced' as const, stressLevel: 4, cycleSymptoms: '' },
  ];

  const today = new Date();

  for (let offset = demoPattern.length - 1; offset >= 0; offset -= 1) {
    const recordedDate = new Date(today);
    recordedDate.setDate(today.getDate() - offset);
    const recordedAt = recordedDate.toISOString().slice(0, 10);
    const pattern = demoPattern[demoPattern.length - 1 - offset];
    const diffDays = Math.floor((recordedDate.getTime() - lastPeriod.getTime()) / 86_400_000);
    const cycleDay = diffDays >= 0 ? (diffDays % menstrualCycle.cycleLength) + 1 : null;

    await patientRepository.upsertWellnessLog(patientId, {
      recordedAt,
      sleepHours: pattern.sleepHours,
      sleepQuality: pattern.sleepQuality,
      wellbeingScore: pattern.wellbeingScore,
      emotionalState: pattern.emotionalState,
      cycleDay,
      cycleSymptoms: pattern.cycleSymptoms,
      stressLevel: pattern.stressLevel,
      notes: offset === 0 ? 'Registro demo del día actual.' : '',
    });
  }

  console.log('Seeded demo wellness logs for María José García.');
}

async function linkDemoPatientAccounts(
  patientService: PatientService,
  userRepository: UserRepository,
): Promise<void> {
  const pacienteProfile = await userRepository.findByEmail('maria.garcia@gemela.ai');

  if (!pacienteProfile) {
    return;
  }

  await patientService.linkAccountOnRegistration(
    pacienteProfile.id,
    pacienteProfile.email,
    pacienteProfile.fullName,
  );
  console.log('Linked demo patient account for maria.garcia@gemela.ai.');
}

async function ensureDemoProductivity(
  medicoProfileId: string,
  calendarRepository: CalendarRepository,
  messagesRepository: MessagesRepository,
  settingsRepository: SettingsRepository,
  userRepository: UserRepository,
  patientRepository: PatientRepository,
): Promise<void> {
  const existingEvents = await calendarRepository.findManyByOwner(medicoProfileId);

  if (existingEvents.length === 0) {
    console.log('No demo calendar events to seed until Maria patient is linked.');
  }

  const pacienteProfile = await userRepository.findByEmail('maria.garcia@gemela.ai');

  if (pacienteProfile) {
    const linkedPatients = await patientRepository.findManyByLinkedUser(pacienteProfile.id);
    const mariaPatient = linkedPatients[0];

    if (mariaPatient) {
      const mariaEvents = await calendarRepository.findManyForPatient(mariaPatient.id, mariaPatient.fullName);

      if (mariaEvents.length === 0) {
        await calendarRepository.create(medicoProfileId, {
          patientId: mariaPatient.id,
          patientName: mariaPatient.fullName,
          title: 'Control ginecológico',
          date: '2026-07-10',
          time: '10:00',
          location: 'Consultorio 2',
          status: 'programada',
          notes: 'Revisión de ciclo menstrual y seguimiento general.',
        });
        console.log('Created demo appointment for maria.garcia@gemela.ai.');
      }
    }
  }

  const medicoConversations = await messagesRepository.findConversationsByOwner(medicoProfileId);

  if (medicoConversations.length === 0) {
    const pacienteProfile = await userRepository.findByEmail('maria.garcia@gemela.ai');
    const medicoProfile = await userRepository.findById(medicoProfileId);

    if (pacienteProfile && medicoProfile) {
      const medicoConv = await messagesRepository.createLinkedConversation({
        ownerUserProfileId: medicoProfileId,
        peerUserProfileId: pacienteProfile.id,
        name: pacienteProfile.fullName,
        participantRole: 'paciente',
      });

      await messagesRepository.createLinkedConversation({
        ownerUserProfileId: pacienteProfile.id,
        peerUserProfileId: medicoProfileId,
        name: medicoProfile.fullName,
        participantRole: 'medico',
        threadId: medicoConv.threadId,
      });

      await messagesRepository.seedMessage(
        medicoConv.id,
        medicoConv.threadId,
        'paciente',
        'Doctora, he notado cambios leves en el ciclo esta semana.',
        '2026-06-29T08:15:00.000Z',
      );
      await messagesRepository.seedMessage(
        medicoConv.id,
        medicoConv.threadId,
        'medico',
        'Gracias por avisar. Registra la fecha y cualquier síntoma asociado.',
        '2026-06-29T08:30:00.000Z',
      );
    }

    console.log('Created demo conversations for medico.');
  }

  for (const demoUser of demoUsers) {
    const supabaseUserId = await findSupabaseUserIdByEmail(demoUser.email);

    if (!supabaseUserId) {
      continue;
    }

    const profile = await userRepository.findBySupabaseUserId(supabaseUserId);

    if (!profile) {
      continue;
    }

    const existingSettings = await settingsRepository.findByUserProfileId(profile.id);

    if (!existingSettings) {
      const roleLabel = demoUser.role === 'medico' ? 'Médico' : demoUser.role === 'paciente' ? 'Paciente' : 'Administrador';
      await settingsRepository.createDefaults(profile.id, demoUser.fullName, demoUser.email, roleLabel);
      console.log(`Created demo settings for ${demoUser.email}.`);
    }
  }

  const pacienteSupabaseId = await findSupabaseUserIdByEmail('maria.garcia@gemela.ai');

  if (pacienteSupabaseId) {
    const pacienteProfile = await userRepository.findBySupabaseUserId(pacienteSupabaseId);

    if (pacienteProfile) {
      const pacienteConversations = await messagesRepository.findConversationsByOwner(pacienteProfile.id);

      if (pacienteConversations.length === 0) {
        const medicoProfile = await userRepository.findById(medicoProfileId);

        if (medicoProfile) {
          const pacienteConv = await messagesRepository.createLinkedConversation({
            ownerUserProfileId: pacienteProfile.id,
            peerUserProfileId: medicoProfileId,
            name: medicoProfile.fullName,
            participantRole: 'medico',
          });

          await messagesRepository.createLinkedConversation({
            ownerUserProfileId: medicoProfileId,
            peerUserProfileId: pacienteProfile.id,
            name: pacienteProfile.fullName,
            participantRole: 'paciente',
            threadId: pacienteConv.threadId,
          });

          await messagesRepository.seedMessage(
            pacienteConv.id,
            pacienteConv.threadId,
            'medico',
            'Hola, recuerda registrar cualquier cambio en tu ciclo o síntomas nuevos.',
            '2026-06-29T08:30:00.000Z',
          );
        }

        console.log('Created demo conversations for paciente.');
      }
    }
  }
}

async function main(): Promise<void> {
  const roleRepository = new RoleRepository(supabaseAdmin);
  const userRepository = new UserRepository(supabaseAdmin);
  const patientRepository = new PatientRepository(supabaseAdmin);
  const calendarRepository = new CalendarRepository(supabaseAdmin);
  const messagesRepository = new MessagesRepository(supabaseAdmin);
  const settingsRepository = new SettingsRepository(supabaseAdmin);
  const roleService = new RoleService(roleRepository);
  const patientService = new PatientService(
    patientRepository,
    userRepository,
    new AiReportRepository(supabaseAdmin),
    messagesRepository,
    new DoctorArchivedPatientsRepository(supabaseAdmin),
  );

  await roleService.ensureDefaultRoles();

  for (const user of demoUsers) {
    await ensureDemoUser(user, roleService, userRepository);
  }

  await ensureDemoPatients(patientService, patientRepository, 'ana.torres@gemela.ai', userRepository);

  const medicoSupabaseId = await findSupabaseUserIdByEmail('ana.torres@gemela.ai');
  const medicoProfile = medicoSupabaseId
    ? await userRepository.findBySupabaseUserId(medicoSupabaseId)
    : null;

  if (medicoProfile) {
    await ensureDemoProductivity(
      medicoProfile.id,
      calendarRepository,
      messagesRepository,
      settingsRepository,
      userRepository,
      patientRepository,
    );
  }

  console.log('Demo users and patients ready.');
}

void main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  });
