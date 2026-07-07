import type { MessagesRepository } from '../repositories/messages.repository';
import type { PatientRecord } from '../repositories/db.types';
import type { UserRepository } from '../repositories/user.repository';

export function isDoctorPatientLink(patient: PatientRecord): boolean {
  return Boolean(
    patient.linkedUserProfileId && patient.ownerUserProfileId !== patient.linkedUserProfileId,
  );
}

export function isPendingCareRequest(patient: PatientRecord): boolean {
  return Boolean(
    patient.linkedUserProfileId && patient.ownerUserProfileId === patient.linkedUserProfileId,
  );
}

export async function ensureDoctorPatientConversation(
  messagesRepository: MessagesRepository,
  userRepository: UserRepository,
  doctorUserProfileId: string,
  patientUserProfileId: string,
): Promise<void> {
  if (!doctorUserProfileId || !patientUserProfileId || doctorUserProfileId === patientUserProfileId) {
    return;
  }

  const [doctorConversationByPeer, patientConversation, doctor, patient] = await Promise.all([
    messagesRepository.findConversationByOwnerAndPeer(doctorUserProfileId, patientUserProfileId),
    messagesRepository.findConversationByOwnerAndPeer(patientUserProfileId, doctorUserProfileId),
    userRepository.findById(doctorUserProfileId),
    userRepository.findById(patientUserProfileId),
  ]);

  if (!doctor || !patient) {
    return;
  }

  let doctorConversation = doctorConversationByPeer;

  if (!doctorConversation) {
    const doctorConversationByName = await messagesRepository.findConversationByOwnerAndName(
      doctorUserProfileId,
      patient.fullName,
    );

    if (
      doctorConversationByName &&
      (!doctorConversationByName.peerUserProfileId ||
        doctorConversationByName.peerUserProfileId === patientUserProfileId)
    ) {
      doctorConversation =
        doctorConversationByName.peerUserProfileId === patientUserProfileId
          ? doctorConversationByName
          : await messagesRepository.updateConversationLink(doctorConversationByName.id, {
              peerUserProfileId: patientUserProfileId,
            });
    }
  }

  if (doctorConversation && patientConversation) {
    return;
  }

  if (doctorConversation && !patientConversation) {
    await messagesRepository.createLinkedConversation({
      ownerUserProfileId: patientUserProfileId,
      peerUserProfileId: doctorUserProfileId,
      name: doctor.fullName,
      participantRole: 'medico',
      threadId: doctorConversation.threadId,
    });
    return;
  }

  if (!doctorConversation && patientConversation) {
    await messagesRepository.createLinkedConversation({
      ownerUserProfileId: doctorUserProfileId,
      peerUserProfileId: patientUserProfileId,
      name: patient.fullName,
      participantRole: 'paciente',
      threadId: patientConversation.threadId,
    });
    return;
  }

  const doctorSide = await messagesRepository.createLinkedConversation({
    ownerUserProfileId: doctorUserProfileId,
    peerUserProfileId: patientUserProfileId,
    name: patient.fullName,
    participantRole: 'paciente',
  });

  await messagesRepository.createLinkedConversation({
    ownerUserProfileId: patientUserProfileId,
    peerUserProfileId: doctorUserProfileId,
    name: doctor.fullName,
    participantRole: 'medico',
    threadId: doctorSide.threadId,
  });
}

export async function ensureConversationsForPatientRecords(
  messagesRepository: MessagesRepository,
  userRepository: UserRepository,
  patients: PatientRecord[],
): Promise<void> {
  const linkedPatients = patients.filter(isDoctorPatientLink);

  await Promise.all(
    linkedPatients.map((patient) =>
      ensureDoctorPatientConversation(
        messagesRepository,
        userRepository,
        patient.ownerUserProfileId,
        patient.linkedUserProfileId!,
      ),
    ),
  );
}
