import type { AiAnalysisStrategy } from '../types';
import type { PatientAiInput } from '../../dto/ai.dto';
import { buildAnalysis } from '../analysis-engine';
import { parseLlmAnalysis } from '../llm-response';
import { requestOpenAiAnalysis } from '../llm-client';
import { env } from '../../config/env';

export class OpenAiStrategy implements AiAnalysisStrategy {
  provider = 'openai' as const;

  async analyze(patient: PatientAiInput) {
    if (env.AI_MODE !== 'live' || !env.OPENAI_API_KEY) {
      return buildAnalysis(patient, this.provider);
    }

    try {
      const content = await requestOpenAiAnalysis(patient);
      return parseLlmAnalysis(content, patient, this.provider);
    } catch {
      return buildAnalysis(patient, this.provider);
    }
  }
}

export const openAiStrategy = new OpenAiStrategy();
