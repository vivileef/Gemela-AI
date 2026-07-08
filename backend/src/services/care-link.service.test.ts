import { describe, expect, it, vi } from 'vitest';
import { ensureDoctorPatientConversation } from './care-link.service';

describe('care-link.service', () => {
  it('crea conversaciones bidireccionales cuando no existen', async () => {
    const messagesRepository = {
      findConversationByOwnerAndPeer: vi.fn().mockResolvedValue(null),
      findConversationByOwnerAndName: vi.fn().mockResolvedValue(null),
      updateConversationLink: vi.fn(),
      createLinkedConversation: vi
        .fn()
        .mockResolvedValueOnce({ threadId: 'thread-1' })
        .mockResolvedValueOnce({ threadId: 'thread-1' }),
    };

    const userRepository = {
      findById: vi
        .fn()
        .mockResolvedValueOnce({ id: 'doctor-1', fullName: 'Dra. Ana' })
        .mockResolvedValueOnce({ id: 'patient-1', fullName: 'María' }),
    };

    await ensureDoctorPatientConversation(
      messagesRepository as never,
      userRepository as never,
      'doctor-1',
      'patient-1',
    );

    expect(messagesRepository.createLinkedConversation).toHaveBeenCalledTimes(2);
  });

  it('no duplica conversaciones existentes', async () => {
    const messagesRepository = {
      findConversationByOwnerAndPeer: vi
        .fn()
        .mockResolvedValueOnce({ threadId: 'thread-1' })
        .mockResolvedValueOnce({ threadId: 'thread-1' }),
      findConversationByOwnerAndName: vi.fn().mockResolvedValue(null),
      updateConversationLink: vi.fn(),
      createLinkedConversation: vi.fn(),
    };

    const userRepository = {
      findById: vi.fn(),
    };

    await ensureDoctorPatientConversation(
      messagesRepository as never,
      userRepository as never,
      'doctor-1',
      'patient-1',
    );

    expect(messagesRepository.createLinkedConversation).not.toHaveBeenCalled();
  });
});
