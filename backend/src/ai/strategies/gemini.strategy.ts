import type { AiAnalysisStrategy } from '../types';
import type { PatientAiInput } from '../../dto/ai.dto';
import { buildAnalysis } from '../analysis-engine';
import { parseLlmAnalysis } from '../llm-response';
import { requestGeminiAnalysis } from '../llm-client';
import { env } from '../../config/env';

export class GeminiStrategy implements AiAnalysisStrategy {
  provider = 'gemini' as const;

  async analyze(patient: PatientAiInput) {
    if (env.AI_MODE !== 'live' || !env.GEMINI_API_KEY) {
      return buildAnalysis(patient, this.provider);
    }

    try {
      const content = await requestGeminiAnalysis(patient);
      return parseLlmAnalysis(content, patient, this.provider);
    } catch {
      return buildAnalysis(patient, this.provider);
    }
  }
}

export const geminiStrategy = new GeminiStrategy();
