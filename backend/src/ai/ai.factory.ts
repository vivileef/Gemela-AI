import { env } from '../config/env';
import { geminiStrategy } from './strategies/gemini.strategy';
import { openAiStrategy } from './strategies/openai.strategy';
import type { AiAnalysisStrategy } from './types';

export function createAiStrategy(): AiAnalysisStrategy {
  return env.AI_PROVIDER === 'gemini' ? geminiStrategy : openAiStrategy;
}