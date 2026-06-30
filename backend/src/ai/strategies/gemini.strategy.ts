import type { AiAnalysisStrategy } from '../types';
import type { PatientAiInput } from '../../dto/ai.dto';
import { buildAnalysis } from '../analysis-engine';

export class GeminiStrategy implements AiAnalysisStrategy {
  provider = 'gemini' as const;

  async analyze(patient: PatientAiInput) {
    return buildAnalysis(patient, this.provider);
  }
}

export const geminiStrategy = new GeminiStrategy();