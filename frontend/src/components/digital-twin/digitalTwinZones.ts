import type { DigitalTwinSummary, Patient, PatientRiskLevel, PatientStatus } from '@/types';

export type BodyZoneId = 'head' | 'chest' | 'abdomen' | 'reproductive' | 'legs';
export type BodyZoneRisk = PatientRiskLevel | 'neutral';

export interface BodyZoneMetric {
  label: string;
  value: string;
}

export interface BodyZoneData {
  id: BodyZoneId;
  label: string;
  riskLevel: BodyZoneRisk;
  summary: string;
  metrics: BodyZoneMetric[];
  notes: string[];
  sourceFields: string[];
}

const riskWeight: Record<BodyZoneRisk, number> = {
  neutral: 0,
  low: 1,
  medium: 2,
  high: 3,
};

export function riskLabel(level: BodyZoneRisk): string {
  return {
    neutral: 'Sin dato',
    low: 'Bajo',
    medium: 'Moderado',
    high: 'Alto',
  }[level];
}

export function riskBadgeVariant(level: BodyZoneRisk) {
  return {
    neutral: 'neutral' as const,
    low: 'success' as const,
    medium: 'warning' as const,
    high: 'danger' as const,
  }[level];
}

export function patientStatusLabel(status: PatientStatus): string {
  return {
    stable: 'Estable',
    monitoring: 'En monitoreo',
    attention: 'Requiere atencion',
  }[status];
}

export function getPriorityZoneId(zones: BodyZoneData[]): BodyZoneId {
  return [...zones].sort(
    (left, right) => riskWeight[right.riskLevel] - riskWeight[left.riskLevel],
  )[0]?.id ?? 'chest';
}

export function buildDigitalTwinZones(
  patient: Patient,
  twinSummary: DigitalTwinSummary | null,
): BodyZoneData[] {
  const bmiRisk = getBmiRisk(patient.bmi);
  const pressureRisk = getBloodPressureRisk(patient.bloodPressure);
  const reproductiveRisk = getReproductiveRisk(patient);
  const headRisk = getHeadRisk(patient);
  const legsRisk = getLegsRisk(patient);
  const status = patientStatusLabel(patient.status);

  return [
    {
      id: 'head',
      label: 'Cabeza',
      riskLevel: headRisk,
      summary:
        headRisk === 'neutral'
          ? 'Sin datos neurologicos especificos registrados.'
          : 'Zona vinculada al historial clinico general y a sintomas descritos.',
      metrics: [
        { label: 'Edad', value: `${patient.age} anos` },
        { label: 'Historial', value: `${patient.history.length} eventos` },
      ],
      notes: [
        patient.medicalHistorySummary || 'Sin antecedentes relevantes en el resumen clinico.',
        patient.allergies.length > 0
          ? `Alergias registradas: ${patient.allergies.join(', ')}.`
          : 'Sin alergias registradas.',
      ],
      sourceFields: ['age', 'medicalHistorySummary', 'allergies', 'history'],
    },
    {
      id: 'chest',
      label: 'Pecho',
      riskLevel: pressureRisk,
      summary: 'Zona asociada a presion arterial, estado general y seguimiento cardiovascular.',
      metrics: [
        { label: 'Presion arterial', value: patient.bloodPressure },
        { label: 'Estado', value: status },
      ],
      notes: [
        findIndicatorNote(
          twinSummary,
          'presi',
          'La lectura de presion arterial se toma desde el ultimo registro clinico.',
        ),
        twinSummary?.state ?? 'Resumen general pendiente de cargar.',
      ],
      sourceFields: ['bloodPressure', 'status', 'riskLevel', 'summary.state'],
    },
    {
      id: 'abdomen',
      label: 'Abdomen',
      riskLevel: bmiRisk,
      summary: 'Zona vinculada a IMC, peso, altura y tendencias metabolicas generales.',
      metrics: [
        { label: 'IMC', value: patient.bmi.toFixed(1) },
        { label: 'Peso / altura', value: `${patient.weightKg} kg / ${patient.heightCm} cm` },
      ],
      notes: [
        findIndicatorNote(
          twinSummary,
          'imc',
          'El IMC se calcula automaticamente con peso y altura.',
        ),
        patient.bmi >= 25
          ? 'Conviene reforzar seguimiento preventivo de peso y habitos.'
          : 'IMC dentro de un rango estable para seguimiento general.',
      ],
      sourceFields: ['bmi', 'weightKg', 'heightCm', 'summary.indicators.IMC'],
    },
    {
      id: 'reproductive',
      label: 'Zona reproductiva',
      riskLevel: reproductiveRisk,
      summary: 'Zona asociada a ciclo menstrual, embarazos y observaciones ginecologicas.',
      metrics: [
        {
          label: 'Ciclo',
          value: patient.menstrualCycle.regular ? 'Regular' : 'Irregular',
        },
        {
          label: 'Ultima menstruacion',
          value: formatClinicalDate(patient.menstrualCycle.lastPeriod),
        },
        { label: 'Embarazos', value: patient.pregnancies.toString() },
      ],
      notes: [
        patient.menstrualCycle.regular
          ? 'Ciclo reportado como regular.'
          : 'Ciclo irregular para seguimiento y registro de variaciones.',
        patient.observations || 'Sin observaciones especificas para esta zona.',
      ],
      sourceFields: [
        'menstrualCycle.regular',
        'menstrualCycle.lastPeriod',
        'menstrualCycle.cycleLength',
        'pregnancies',
        'observations',
      ],
    },
    {
      id: 'legs',
      label: 'Piernas',
      riskLevel: legsRisk,
      summary: 'Zona preparada para registrar movilidad, edema, dolor o actividad fisica.',
      metrics: [
        { label: 'IMC asociado', value: patient.bmi.toFixed(1) },
        { label: 'Controles', value: `${patient.history.length} eventos` },
      ],
      notes: [
        legsRisk === 'neutral'
          ? 'No hay datos especificos de movilidad en el modelo actual.'
          : 'El IMC y el historial sugieren mantener observacion funcional.',
        'Puede conectarse con futuros campos de dolor, edema, pasos o actividad.',
      ],
      sourceFields: ['bmi', 'history', 'future.mobility'],
    },
  ];
}

function getBmiRisk(bmi: number): BodyZoneRisk {
  if (!Number.isFinite(bmi) || bmi <= 0) {
    return 'neutral';
  }

  if (bmi >= 30) {
    return 'high';
  }

  if (bmi >= 25 || bmi < 18.5) {
    return 'medium';
  }

  return 'low';
}

function getBloodPressureRisk(value: string): BodyZoneRisk {
  const readings = value.match(/\d+/g)?.map(Number) ?? [];
  const [systolic, diastolic] = readings;

  if (!systolic || !diastolic) {
    return 'neutral';
  }

  if (systolic >= 140 || diastolic >= 90) {
    return 'high';
  }

  if (systolic >= 130 || diastolic >= 80) {
    return 'medium';
  }

  return 'low';
}

function getReproductiveRisk(patient: Patient): BodyZoneRisk {
  if (!patient.menstrualCycle.regular && patient.history.length >= 3) {
    return 'high';
  }

  if (!patient.menstrualCycle.regular) {
    return 'medium';
  }

  return 'low';
}

function getHeadRisk(patient: Patient): BodyZoneRisk {
  const searchableText = [
    patient.medicalHistorySummary,
    patient.observations,
    ...patient.history.flatMap((entry) => [entry.title, entry.notes]),
  ]
    .join(' ')
    .toLowerCase();

  if (/(cefalea|migra|mareo|neuro|vision|dolor de cabeza)/u.test(searchableText)) {
    return 'medium';
  }

  return patient.medicalHistorySummary || patient.history.length > 0 ? 'low' : 'neutral';
}

function getLegsRisk(patient: Patient): BodyZoneRisk {
  if (patient.bmi >= 30 && patient.history.length >= 2) {
    return 'medium';
  }

  if (patient.bmi >= 30) {
    return 'low';
  }

  return 'neutral';
}

function findIndicatorNote(
  twinSummary: DigitalTwinSummary | null,
  labelFragment: string,
  fallback: string,
): string {
  return (
    twinSummary?.indicators.find((indicator) =>
      indicator.label.toLowerCase().includes(labelFragment),
    )?.note ?? fallback
  );
}

function formatClinicalDate(value: string): string {
  if (!value) {
    return 'No registrada';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
