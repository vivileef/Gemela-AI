import {
  DEFAULT_WELLNESS_PROFILE,
  type PatientWellnessProfileDto,
} from '../dto/patient.dto';

const SLEEP_QUALITY_LABELS: Record<PatientWellnessProfileDto['sleepQuality'], string> = {
  poor: 'Mala',
  fair: 'Regular',
  good: 'Buena',
  excellent: 'Excelente',
};

const EMOTIONAL_LABELS: Record<PatientWellnessProfileDto['emotionalState'], string> = {
  low: 'Bajo',
  balanced: 'Equilibrado',
  elevated: 'Elevado',
};

export function normalizeWellnessProfile(
  profile?: Partial<PatientWellnessProfileDto> | null,
): PatientWellnessProfileDto {
  if (!profile) {
    return DEFAULT_WELLNESS_PROFILE;
  }

  return {
    ...DEFAULT_WELLNESS_PROFILE,
    ...profile,
    biomarkers: profile.biomarkers ?? DEFAULT_WELLNESS_PROFILE.biomarkers,
  };
}

export function formatWellnessForPrompt(profile: PatientWellnessProfileDto): string[] {
  return [
    `Horas de sueño: ${profile.sleepHours}`,
    `Calidad del sueño: ${SLEEP_QUALITY_LABELS[profile.sleepQuality]}`,
    `Bienestar general: ${profile.wellbeingScore}/10`,
    `Estado emocional: ${EMOTIONAL_LABELS[profile.emotionalState]}`,
    `Salud hormonal: ${profile.hormonalHealth || 'Sin registro'}`,
    `Plan de prevención: ${profile.preventionPlan || 'Sin registro'}`,
    profile.biomarkers.length
      ? `Biomarcadores: ${profile.biomarkers
          .map((marker) => `${marker.label} ${marker.value}${marker.unit ? ` ${marker.unit}` : ''}`)
          .join(', ')}`
      : 'Biomarcadores: Sin registro',
  ];
}

export function calculateWellnessScoreAdjustment(profile: PatientWellnessProfileDto): number {
  let adjustment = 0;

  if (profile.sleepHours < 6) adjustment -= 6;
  else if (profile.sleepHours < 7) adjustment -= 3;
  else if (profile.sleepHours >= 8) adjustment += 2;

  if (profile.sleepQuality === 'poor') adjustment -= 6;
  else if (profile.sleepQuality === 'fair') adjustment -= 3;
  else if (profile.sleepQuality === 'excellent') adjustment += 2;

  if (profile.wellbeingScore <= 4) adjustment -= 8;
  else if (profile.wellbeingScore <= 6) adjustment -= 4;
  else if (profile.wellbeingScore >= 8) adjustment += 3;

  if (profile.emotionalState === 'low') adjustment -= 6;
  else if (profile.emotionalState === 'elevated') adjustment -= 2;

  return adjustment;
}

export function buildWellnessRiskFactors(profile: PatientWellnessProfileDto): string[] {
  const factors: string[] = [];

  if (profile.sleepHours < 7) {
    factors.push('Sueño por debajo del rango recomendado (7-8 h).');
  }

  if (profile.sleepQuality === 'poor' || profile.sleepQuality === 'fair') {
    factors.push(`Calidad del sueño ${SLEEP_QUALITY_LABELS[profile.sleepQuality].toLowerCase()}.`);
  }

  if (profile.wellbeingScore <= 5) {
    factors.push('Bienestar general bajo según autorreporte.');
  }

  if (profile.emotionalState === 'low') {
    factors.push('Estado emocional bajo; conviene seguimiento.');
  }

  if (profile.emotionalState === 'elevated') {
    factors.push('Estado emocional elevado; vigilar estrés y descanso.');
  }

  if (profile.hormonalHealth.trim()) {
    factors.push(`Salud hormonal: ${profile.hormonalHealth}`);
  }

  profile.biomarkers.forEach((marker) => {
    factors.push(`Biomarcador ${marker.label}: ${marker.value}${marker.unit ? ` ${marker.unit}` : ''}.`);
  });

  return factors;
}

export function buildWellnessRecommendations(profile: PatientWellnessProfileDto): string[] {
  const recommendations: string[] = [];

  if (profile.sleepHours < 7) {
    recommendations.push('Priorizar higiene del sueño con meta de 7-8 horas diarias.');
  }

  if (profile.sleepQuality === 'poor' || profile.sleepQuality === 'fair') {
    recommendations.push('Mejorar rutinas de descanso y reducir pantallas antes de dormir.');
  }

  if (profile.wellbeingScore <= 6) {
    recommendations.push('Registrar bienestar diario y compartir cambios con el equipo médico.');
  }

  if (profile.emotionalState === 'low') {
    recommendations.push('Considerar apoyo emocional y actividades de autocuidado.');
  }

  if (profile.preventionPlan.trim()) {
    recommendations.push(`Continuar plan de prevención: ${profile.preventionPlan}`);
  } else {
    recommendations.push('Definir y seguir un plan de prevención ginecológica personalizado.');
  }

  return recommendations;
}

export function buildWellnessTwinIndicators(profile: PatientWellnessProfileDto) {
  return [
    {
      label: 'Sueño',
      value: `${profile.sleepHours}h`,
      note: `Calidad ${SLEEP_QUALITY_LABELS[profile.sleepQuality].toLowerCase()}`,
      trend: profile.sleepHours < 7 ? ('down' as const) : profile.sleepQuality === 'excellent' ? ('up' as const) : ('stable' as const),
    },
    {
      label: 'Bienestar',
      value: `${profile.wellbeingScore}/10`,
      note: `Estado emocional ${EMOTIONAL_LABELS[profile.emotionalState].toLowerCase()}`,
      trend:
        profile.wellbeingScore >= 8
          ? ('up' as const)
          : profile.wellbeingScore <= 5
            ? ('down' as const)
            : ('stable' as const),
    },
  ];
}

export interface WellnessLogTrendPoint {
  recordedAt: string;
  sleepHours: number;
  sleepQuality: PatientWellnessProfileDto['sleepQuality'];
  wellbeingScore: number;
  emotionalState: PatientWellnessProfileDto['emotionalState'];
  stressLevel: number | null;
  cycleDay: number | null;
  cycleSymptoms: string;
}

function average(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function compareTrend(recent: number, baseline: number, threshold = 0.4): 'up' | 'down' | 'stable' {
  if (recent - baseline >= threshold) return 'up';
  if (baseline - recent >= threshold) return 'down';
  return 'stable';
}

export function buildWellnessLogTrendSummary(logs: WellnessLogTrendPoint[]): string[] {
  if (!logs.length) {
    return ['Sin registros diarios de bienestar en los últimos 30 días.'];
  }

  const avgSleep = average(logs.map((log) => log.sleepHours));
  const avgWellbeing = average(logs.map((log) => log.wellbeingScore));
  const stressLogs = logs.filter((log) => log.stressLevel !== null);
  const avgStress = stressLogs.length ? average(stressLogs.map((log) => log.stressLevel ?? 0)) : null;
  const recent = logs.slice(-7);
  const older = logs.slice(0, Math.max(0, logs.length - 7));
  const recentSleep = average(recent.map((log) => log.sleepHours));
  const olderSleep = older.length ? average(older.map((log) => log.sleepHours)) : recentSleep;
  const recentWellbeing = average(recent.map((log) => log.wellbeingScore));
  const olderWellbeing = older.length ? average(older.map((log) => log.wellbeingScore)) : recentWellbeing;
  const sleepTrend = compareTrend(recentSleep, olderSleep, 0.3);
  const wellbeingTrend = compareTrend(recentWellbeing, olderWellbeing, 0.5);
  const symptomDays = logs.filter((log) => log.cycleSymptoms.trim()).length;

  const lines = [
    `Registros diarios: ${logs.length} días en el período analizado.`,
    `Promedio de sueño: ${avgSleep.toFixed(1)} h (${sleepTrend === 'up' ? 'mejorando' : sleepTrend === 'down' ? 'en descenso' : 'estable'} en la última semana).`,
    `Promedio de bienestar: ${avgWellbeing.toFixed(1)}/10 (${wellbeingTrend === 'up' ? 'mejorando' : wellbeingTrend === 'down' ? 'en descenso' : 'estable'} en la última semana).`,
  ];

  if (avgStress !== null) {
    lines.push(`Estrés promedio: ${avgStress.toFixed(1)}/10.`);
  }

  if (symptomDays > 0) {
    lines.push(`Síntomas de ciclo registrados en ${symptomDays} día(s).`);
  }

  return lines;
}

export function formatWellnessLogsForPrompt(logs: WellnessLogTrendPoint[]): string[] {
  if (!logs.length) {
    return ['Sin historial temporal de bienestar.'];
  }

  return [
    'Historial temporal de bienestar (últimos 30 días):',
    ...buildWellnessLogTrendSummary(logs).map((line) => `- ${line}`),
    ...logs
      .slice(-5)
      .map(
        (log) =>
          `- ${log.recordedAt}: sueño ${log.sleepHours}h, bienestar ${log.wellbeingScore}/10` +
          `${log.stressLevel !== null ? `, estrés ${log.stressLevel}/10` : ''}` +
          `${log.cycleDay ? `, día ciclo ${log.cycleDay}` : ''}` +
          `${log.cycleSymptoms ? `, síntomas: ${log.cycleSymptoms}` : ''}`,
      ),
  ];
}

export function calculateWellnessLogScoreAdjustment(logs: WellnessLogTrendPoint[]): number {
  if (!logs.length) return 0;

  const recent = logs.slice(-7);
  let adjustment = 0;
  const avgSleep = average(recent.map((log) => log.sleepHours));
  const avgWellbeing = average(recent.map((log) => log.wellbeingScore));
  const stressLogs = recent.filter((log) => log.stressLevel !== null);
  const avgStress = stressLogs.length ? average(stressLogs.map((log) => log.stressLevel ?? 0)) : null;

  if (avgSleep < 6) adjustment -= 5;
  else if (avgSleep < 7) adjustment -= 2;
  else if (avgSleep >= 8) adjustment += 2;

  if (avgWellbeing <= 5) adjustment -= 6;
  else if (avgWellbeing <= 6) adjustment -= 3;
  else if (avgWellbeing >= 8) adjustment += 2;

  if (avgStress !== null) {
    if (avgStress >= 7) adjustment -= 4;
    else if (avgStress <= 4) adjustment += 1;
  }

  const lowDays = recent.filter((log) => log.emotionalState === 'low').length;
  if (lowDays >= 3) adjustment -= 3;

  return adjustment;
}

export function buildWellnessLogRiskFactors(logs: WellnessLogTrendPoint[]): string[] {
  if (!logs.length) return [];

  const factors: string[] = [];
  const recent = logs.slice(-7);
  const avgSleep = average(recent.map((log) => log.sleepHours));
  const avgWellbeing = average(recent.map((log) => log.wellbeingScore));
  const stressLogs = recent.filter((log) => log.stressLevel !== null);
  const avgStress = stressLogs.length ? average(stressLogs.map((log) => log.stressLevel ?? 0)) : null;

  if (avgSleep < 7) {
    factors.push(`Tendencia reciente: sueño promedio ${avgSleep.toFixed(1)} h (por debajo del objetivo).`);
  }

  if (avgWellbeing <= 6) {
    factors.push(`Tendencia reciente: bienestar promedio ${avgWellbeing.toFixed(1)}/10.`);
  }

  if (avgStress !== null && avgStress >= 6) {
    factors.push(`Tendencia reciente: estrés elevado (${avgStress.toFixed(1)}/10).`);
  }

  const symptomLogs = recent.filter((log) => log.cycleSymptoms.trim());
  if (symptomLogs.length >= 2) {
    factors.push('Síntomas de ciclo recurrentes en los últimos registros.');
  }

  return factors;
}

export function buildWellnessLogRecommendations(logs: WellnessLogTrendPoint[]): string[] {
  if (!logs.length) return [];

  const recommendations: string[] = [];
  const recent = logs.slice(-7);
  const avgSleep = average(recent.map((log) => log.sleepHours));
  const avgWellbeing = average(recent.map((log) => log.wellbeingScore));
  const stressLogs = recent.filter((log) => log.stressLevel !== null);
  const avgStress = stressLogs.length ? average(stressLogs.map((log) => log.stressLevel ?? 0)) : null;

  if (avgSleep < 7) {
    recommendations.push('La tendencia de sueño sugiere reforzar rutinas de descanso esta semana.');
  }

  if (avgWellbeing <= 6) {
    recommendations.push('El bienestar autorreportado ha bajado; conviene registrar causas y compartirlas con el equipo médico.');
  }

  if (avgStress !== null && avgStress >= 6) {
    recommendations.push('El estrés reciente es elevado; priorizar técnicas de regulación y pausas activas.');
  }

  if (recent.some((log) => log.cycleSymptoms.trim())) {
    recommendations.push('Documentar síntomas de ciclo junto al día del ciclo para correlacionar patrones.');
  }

  return recommendations;
}

export function buildWellnessLogTwinIndicators(logs: WellnessLogTrendPoint[]) {
  if (!logs.length) {
    return [];
  }

  const recent = logs.slice(-7);
  const older = logs.slice(0, Math.max(0, logs.length - 7));
  const recentSleep = average(recent.map((log) => log.sleepHours));
  const olderSleep = older.length ? average(older.map((log) => log.sleepHours)) : recentSleep;
  const recentWellbeing = average(recent.map((log) => log.wellbeingScore));
  const olderWellbeing = older.length ? average(older.map((log) => log.wellbeingScore)) : recentWellbeing;
  const stressLogs = recent.filter((log) => log.stressLevel !== null);
  const avgStress = stressLogs.length ? average(stressLogs.map((log) => log.stressLevel ?? 0)) : null;

  const indicators = [
    {
      label: 'Tendencia sueño',
      value: `${recentSleep.toFixed(1)}h`,
      note: `${recent.length} registros recientes`,
      trend: compareTrend(recentSleep, olderSleep, 0.3),
    },
    {
      label: 'Tendencia bienestar',
      value: `${recentWellbeing.toFixed(1)}/10`,
      note: 'Promedio última semana',
      trend: compareTrend(recentWellbeing, olderWellbeing, 0.5),
    },
  ];

  if (avgStress !== null) {
    indicators.push({
      label: 'Estrés reciente',
      value: `${avgStress.toFixed(1)}/10`,
      note: 'Promedio última semana',
      trend: avgStress >= 7 ? ('up' as const) : avgStress <= 4 ? ('down' as const) : ('stable' as const),
    });
  }

  return indicators;
}

export function mapWellnessLogsToTrendPoints(
  logs: Array<{
    recordedAt: string;
    sleepHours: number;
    sleepQuality: PatientWellnessProfileDto['sleepQuality'];
    wellbeingScore: number;
    emotionalState: PatientWellnessProfileDto['emotionalState'];
    stressLevel?: number | null;
    cycleDay?: number | null;
    cycleSymptoms?: string;
  }>,
): WellnessLogTrendPoint[] {
  return logs.map((log) => ({
    recordedAt: log.recordedAt,
    sleepHours: log.sleepHours,
    sleepQuality: log.sleepQuality,
    wellbeingScore: log.wellbeingScore,
    emotionalState: log.emotionalState,
    stressLevel: log.stressLevel ?? null,
    cycleDay: log.cycleDay ?? null,
    cycleSymptoms: log.cycleSymptoms ?? '',
  }));
}
