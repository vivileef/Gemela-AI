import { randomUUID } from 'node:crypto';
import type {
  AiJobDto,
  AiJobMode,
  AiJobProgressCallback,
  AiJobStage,
  AiJobStatus,
  CreateAiJobInput,
} from '../dto/ai-job.dto';
import { HttpError } from '../utils/http-error';
import type { AiService } from '../ai/ai.service';

interface AiJobContext {
  userProfileId: string;
  roles: string[];
}

interface StoredAiJob {
  id: string;
  userProfileId: string;
  patientId: string;
  mode: AiJobMode;
  status: AiJobStatus;
  progress: number;
  stage: AiJobStage;
  reportId: string | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
  input: CreateAiJobInput;
}

const JOB_TTL_MS = 60 * 60 * 1000;

export class AiJobService {
  private readonly jobs = new Map<string, StoredAiJob>();

  constructor(private readonly aiService: AiService) {}

  async createJob(context: AiJobContext, input: CreateAiJobInput): Promise<AiJobDto> {
    const patientId = input.patientId ?? input.patient?.id;

    if (!patientId) {
      throw new HttpError(400, 'Debes indicar un paciente registrado para generar el análisis.');
    }

    this.pruneExpiredJobs();

    const job: StoredAiJob = {
      id: randomUUID(),
      userProfileId: context.userProfileId,
      patientId,
      mode: input.mode,
      status: 'queued',
      progress: 0,
      stage: 'queued',
      reportId: null,
      errorMessage: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
      input,
    };

    this.jobs.set(job.id, job);
    setImmediate(() => {
      void this.processJob(job.id, context);
    });

    return this.mapToDto(job);
  }

  getJob(context: AiJobContext, jobId: string): AiJobDto {
    const job = this.jobs.get(jobId);

    if (!job || job.userProfileId !== context.userProfileId) {
      throw new HttpError(404, 'Trabajo de análisis no encontrado.');
    }

    return this.mapToDto(job);
  }

  private async processJob(jobId: string, context: AiJobContext): Promise<void> {
    const job = this.jobs.get(jobId);

    if (!job) {
      return;
    }

    this.updateJob(job, { status: 'running', stage: 'loading_patient', progress: 10 });

    try {
      const onProgress: AiJobProgressCallback = (update) => {
        this.updateJob(job, {
          stage: update.stage,
          progress: update.progress,
          status: 'running',
        });
      };

      const report =
        job.mode === 'regenerate'
          ? await this.aiService.regenerateAndStore(
              {
                userProfileId: context.userProfileId,
                roles: context.roles,
                patientId: job.patientId,
              },
              onProgress,
            )
          : await this.aiService.analyzeAndStore(
              {
                userProfileId: context.userProfileId,
                roles: context.roles,
                patientId: job.patientId,
              },
              onProgress,
            );

      this.updateJob(job, {
        status: 'completed',
        stage: 'completed',
        progress: 100,
        reportId: report.id,
        completedAt: new Date(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No fue posible completar el análisis IA.';
      this.updateJob(job, {
        status: 'failed',
        stage: 'failed',
        progress: 100,
        errorMessage: message,
        completedAt: new Date(),
      });
    }
  }

  private updateJob(
    job: StoredAiJob,
    update: Partial<Pick<StoredAiJob, 'status' | 'stage' | 'progress' | 'reportId' | 'errorMessage' | 'completedAt'>>,
  ): void {
    Object.assign(job, update, { updatedAt: new Date() });
    this.jobs.set(job.id, job);
  }

  private pruneExpiredJobs(): void {
    const threshold = Date.now() - JOB_TTL_MS;

    for (const [jobId, job] of this.jobs.entries()) {
      if (job.updatedAt.getTime() < threshold) {
        this.jobs.delete(jobId);
      }
    }
  }

  private mapToDto(job: StoredAiJob): AiJobDto {
    return {
      id: job.id,
      patientId: job.patientId,
      mode: job.mode,
      status: job.status,
      progress: job.progress,
      stage: job.stage,
      reportId: job.reportId,
      errorMessage: job.errorMessage,
      createdAt: job.createdAt.toISOString(),
      updatedAt: job.updatedAt.toISOString(),
      completedAt: job.completedAt?.toISOString() ?? null,
    };
  }
}
