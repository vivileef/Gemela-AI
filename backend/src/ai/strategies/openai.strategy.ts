import type { AiAnalysisStrategy } from '../types';
import type { PatientAiInput } from '../../dto/ai.dto';
import { buildAnalysis } from '../analysis-engine';

export class OpenAiStrategy implements AiAnalysisStrategy {
  provider = 'openai' as const;

  async analyze(patient: PatientAiInput) {
    return buildAnalysis(patient, this.provider);
  }
}

export const openAiStrategy = new OpenAiStrategy();