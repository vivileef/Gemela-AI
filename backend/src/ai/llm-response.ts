import type { AiAnalysisResultDto } from '../dto/ai.dto';
import { buildAnalysis } from './analysis-engine';
import { DISCLAIMER } from './prompt-builder';
import type { PatientAiInput } from '../dto/ai.dto';

interface ParsedLlmPayload {
  summary?: unknown;
  riskFactors?: unknown;
  recommendations?: unknown;
  healthScore?: unknown;
}

function extractJsonObject(content: string): ParsedLlmPayload | null {
  const trimmed = content.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;

  try {
    return JSON.parse(candidate) as ParsedLlmPayload;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');

    if (start === -1 || end === -1 || end <= start) {
      return null;
    }

    try {
      return JSON.parse(candidate.slice(start, end + 1)) as ParsedLlmPayload;
    } catch {
      return null;
    }
  }
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export function parseLlmAnalysis(
  content: string,
  patient: PatientAiInput,
  provider: AiAnalysisResultDto['provider'],
): AiAnalysisResultDto {
  const parsed = extractJsonObject(content);
  const fallback = buildAnalysis(patient, provider);

  if (!parsed) {
    return fallback;
  }

  const summary = typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : fallback.summary;
  const riskFactors = asStringList(parsed.riskFactors);
  const recommendations = asStringList(parsed.recommendations);
  const healthScoreRaw = typeof parsed.healthScore === 'number' ? parsed.healthScore : fallback.healthScore;
  const healthScore = Math.max(50, Math.min(96, Math.round(healthScoreRaw)));

  return {
    summary,
    riskFactors: riskFactors.length ? riskFactors : fallback.riskFactors,
    recommendations: recommendations.length ? recommendations : fallback.recommendations,
    healthScore,
    disclaimer: DISCLAIMER,
    provider,
  };
}
