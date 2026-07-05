import type { RoleCode } from '../dto/auth.dto';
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
      if (demoPatient.contactEmail && medicoPatient.contactEmail !== demoPatient.contactEmail) {
        await patientRepository.update(medicoPatient.id, {
          fullName: medicoPatient.fullName,
          age: medicoPatient.age,
          weightKg: medicoPatient.weightKg,
          heightCm: medicoPatient.heightCm,
          bloodPressure: medicoPatient.bloodPressure,
          medicalHistorySummary: medicoPatient.medicalHistorySummary,
          medications: medicoPatient.medications,
          allergies: medicoPatient.allergies,
          menstrualCycle: medicoPatient.menstrualCycle,
          pregnancies: medicoPatient.pregnancies,
          observations: medicoPatient.observations,
          contactEmail: demoPatient.contactEmail,
          bmi: medicoPatient.bmi,
          riskLevel: medicoPatient.riskLevel,
          status: medicoPatient.status,
        });
      }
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
    await calendarRepository.create(medicoProfileId, {
      patientName: 'Ana Torres',
      title: 'Control preventivo',
      date: '2026-06-30',
      time: '09:30',
      location: 'Consultorio 2',
      status: 'programada',
      notes: 'Revisar síntomas y cerrar seguimiento mensual.',
    });
    await calendarRepository.create(medicoProfileId, {
      patientName: 'Laura Méndez',
      title: 'Lectura de análisis',
      date: '2026-07-01',
      time: '11:00',
      location: 'Sala virtual',
      status: 'pendiente',
      notes: 'Confirmar cambios recientes y ajustar recomendaciones.',
    });
    console.log('Created demo calendar events.');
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
  const patientService = new PatientService(patientRepository, userRepository, new AiReportRepository(supabaseAdmin));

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
