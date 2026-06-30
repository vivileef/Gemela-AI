import type { AiAnalysisResultDto, PatientAiInput } from '../dto/ai.dto';

export interface AiAnalysisStrategy {
  provider: 'openai' | 'gemini';
  analyze(patient: PatientAiInput): Promise<AiAnalysisResultDto>;
}