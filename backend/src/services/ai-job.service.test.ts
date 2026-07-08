import { describe, expect, it, vi } from 'vitest';
import { AiJobService } from '../services/ai-job.service';

describe('AiJobService', () => {
  it('crea un trabajo y lo completa con progreso', async () => {
    const aiService = {
      analyzeAndStore: vi.fn().mockImplementation(async (_context, onProgress) => {
        onProgress?.({ stage: 'analyzing', progress: 50 });
        return {
          id: 'report-1',
          patientId: 'patient-1',
        };
      }),
      regenerateAndStore: vi.fn(),
    };

    const service = new AiJobService(aiService as never);
    const job = await service.createJob(
      { userProfileId: 'doctor-1', roles: ['medico'] },
      { patientId: 'patient-1', mode: 'analyze' },
    );

    expect(job.status).toBe('queued');

    await new Promise((resolve) => setTimeout(resolve, 20));

    const updated = service.getJob({ userProfileId: 'doctor-1', roles: ['medico'] }, job.id);
    expect(updated.status).toBe('completed');
    expect(updated.reportId).toBe('report-1');
    expect(updated.progress).toBe(100);
  });
});
