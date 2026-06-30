import type {
  DigitalTwinSummary,
  HistoryCategory,
  MedicalHistoryEntry,
  Patient,
  PatientRiskLevel,
  PatientStatus,
} from '@/types';

interface PatientInput {
  fullName: string;
  age: number;
  weightKg: number;
  heightCm: number;
  bloodPressure: string;
  medicalHistorySummary: string;
  medications: string[];
  allergies: string[];
  menstrualCycle: {
    regular: boolean;
    lastPeriod: string;
    cycleLength: number;
  };
  pregnancies: number;
  observations: string;
}

interface HistoryInput {
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

const STORAGE_KEY = 'gemela-patients-v1';

const seedPatients: Patient[] = [
  {
    id: 'b7c8d3e4-5f60-41a2-9f3f-7e0c8d7b9a11',
    fullName: 'Ana Torres',
    age: 34,
    weightKg: 68,
    heightCm: 164,
    bmi: 25.3,
    bloodPressure: '118/76 mmHg',
    medicalHistorySummary: 'Antecedente de migraña ocasional y seguimiento ginecológico anual.',
    medications: ['Vitamina D', 'Magnesio'],
    allergies: ['Penicilina'],
    menstrualCycle: {
      regular: true,
      lastPeriod: '2026-06-12',
      cycleLength: 28,
    },
    pregnancies: 1,
    observations: 'Mantener hábitos de sueño y control de estrés.',
    riskLevel: 'low',
    status: 'stable',
    history: [
      {
        id: 'history-1',
        date: '2026-06-08',
        category: 'consulta',
        title: 'Control preventivo',
        notes: 'Sin hallazgos relevantes. Se recomienda seguimiento anual.',
      },
    ],
    createdAt: '2026-05-15T09:00:00.000Z',
    updatedAt: '2026-06-08T14:30:00.000Z',
  },
  {
    id: '2c4d5e6f-7a80-41b2-9d1a-8b2f0b9c2d22',
    fullName: 'Laura Méndez',
    age: 41,
    weightKg: 82,
    heightCm: 160,
    bmi: 32.0,
    bloodPressure: '132/84 mmHg',
    medicalHistorySummary: 'Control de peso, ciclos irregulares y antecedente de anemia leve.',
    medications: ['Hierro'],
    allergies: ['Ninguna conocida'],
    menstrualCycle: {
      regular: false,
      lastPeriod: '2026-05-28',
      cycleLength: 31,
    },
    pregnancies: 2,
    observations: 'Vigilar cambios en el ciclo y reforzar actividad física.',
    riskLevel: 'medium',
    status: 'monitoring',
    history: [
      {
        id: 'history-2',
        date: '2026-06-01',
        category: 'laboratorio',
        title: 'Hemoglobina control',
        notes: 'Parámetros estables respecto al control previo.',
      },
    ],
    createdAt: '2026-05-03T10:00:00.000Z',
    updatedAt: '2026-06-01T11:20:00.000Z',
  },
];

class PatientsService {
  async listPatients(): Promise<Patient[]> {
    return this.readPatients();
  }

  async getPatient(patientId: string): Promise<Patient | undefined> {
    return this.readPatients().find((patient) => patient.id === patientId);
  }

  async savePatient(input: PatientInput, patientId?: string): Promise<Patient> {
    const patients = this.readPatients();
    const timestamp = new Date().toISOString();
    const patient = this.mapToPatient(input, patientId ?? crypto.randomUUID(), timestamp, patientId);

    const nextPatients = patientId
      ? patients.map((currentPatient) => (currentPatient.id === patientId ? patient : currentPatient))
      : [patient, ...patients];

    this.writePatients(nextPatients);

    return patient;
  }

  async deletePatient(patientId: string): Promise<void> {
    const nextPatients = this.readPatients().filter((patient) => patient.id !== patientId);
    this.writePatients(nextPatients);
  }

  async addHistoryEntry(patientId: string, input: HistoryInput): Promise<Patient> {
    const patients = this.readPatients();
    const index = patients.findIndex((patient) => patient.id === patientId);

    if (index < 0) {
      throw new Error('Paciente no encontrado.');
    }

    const entry: MedicalHistoryEntry = {
      id: crypto.randomUUID(),
      ...input,
    };

    const updatedPatient = {
      ...patients[index],
      history: [entry, ...patients[index].history],
      updatedAt: new Date().toISOString(),
    };

    const nextPatients = [...patients];
    nextPatients[index] = this.recalculatePatient(updatedPatient);
    this.writePatients(nextPatients);

    return nextPatients[index];
  }

  async getTwinSummary(patientId: string): Promise<DigitalTwinSummary> {
    const patient = await this.getPatient(patientId);

    if (!patient) {
      throw new Error('Paciente no encontrado.');
    }

    return this.buildTwinSummary(patient);
  }

  private readPatients(): Patient[] {
    if (typeof window === 'undefined') {
      return seedPatients;
    }

    const serialized = window.localStorage.getItem(STORAGE_KEY);

    if (!serialized) {
      this.writePatients(seedPatients);
      return seedPatients;
    }

    try {
      const parsed = JSON.parse(serialized) as Patient[];
      return parsed.map((patient) => this.recalculatePatient(patient));
    } catch {
      this.writePatients(seedPatients);
      return seedPatients;
    }
  }

  private writePatients(patients: Patient[]): void {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  }

  private mapToPatient(
    input: PatientInput,
    patientId: string,
    timestamp: string,
    previousId?: string,
  ): Patient {
    const patient: Patient = {
      id: patientId,
      fullName: input.fullName,
      age: input.age,
      weightKg: input.weightKg,
      heightCm: input.heightCm,
      bmi: this.calculateBmi(input.weightKg, input.heightCm),
      bloodPressure: input.bloodPressure,
      medicalHistorySummary: input.medicalHistorySummary,
      medications: input.medications,
      allergies: input.allergies,
      menstrualCycle: input.menstrualCycle,
      pregnancies: input.pregnancies,
      observations: input.observations,
      riskLevel: 'low',
      status: 'stable',
      history: previousId ? (this.getPatientSync(previousId)?.history ?? []) : [],
      createdAt: previousId ? this.getPatientSync(previousId)?.createdAt ?? timestamp : timestamp,
      updatedAt: timestamp,
    };

    return this.recalculatePatient(patient);
  }

  private getPatientSync(patientId: string): Patient | undefined {
    return this.readPatients().find((patient) => patient.id === patientId);
  }

  private recalculatePatient(patient: Patient): Patient {
    const riskLevel = this.calculateRiskLevel(patient);
    const status = this.calculateStatus(riskLevel, patient);

    return {
      ...patient,
      bmi: this.calculateBmi(patient.weightKg, patient.heightCm),
      riskLevel,
      status,
    };
  }

  private calculateBmi(weightKg: number, heightCm: number): number {
    const heightM = heightCm / 100;
    return Number((weightKg / (heightM * heightM)).toFixed(1));
  }

  private calculateRiskLevel(patient: Patient): PatientRiskLevel {
    let score = 0;

    if (patient.bmi >= 30) score += 2;
    else if (patient.bmi >= 25) score += 1;

    if (patient.age >= 40) score += 1;
    if (!patient.menstrualCycle.regular) score += 1;
    if (patient.history.length >= 3) score += 1;
    if (patient.medications.length >= 3) score += 1;

    if (score >= 4) return 'high';
    if (score >= 2) return 'medium';
    return 'low';
  }

  private calculateStatus(riskLevel: PatientRiskLevel, patient: Patient): PatientStatus {
    if (riskLevel === 'high') return 'attention';
    if (riskLevel === 'medium') return patient.history.length > 0 ? 'monitoring' : 'attention';
    return 'stable';
  }

  private buildTwinSummary(patient: Patient): DigitalTwinSummary {
    const riskLevel = this.calculateRiskLevel(patient);
    const healthScore = this.calculateHealthScore(patient, riskLevel);

    return {
      patientId: patient.id,
      patientName: patient.fullName,
      healthScore,
      state: this.describeState(healthScore),
      riskLevel,
      indicators: [
        {
          label: 'IMC',
          value: patient.bmi.toFixed(1),
          note: 'Índice calculado a partir del peso y la altura.',
          trend: patient.bmi >= 30 ? 'up' : patient.bmi >= 25 ? 'stable' : 'down',
        },
        {
          label: 'Presión arterial',
          value: patient.bloodPressure,
          note: 'Lectura registrada en el último control.',
          trend: riskLevel === 'high' ? 'up' : 'stable',
        },
        {
          label: 'Seguimiento',
          value: patient.history.length.toString(),
          note: 'Entradas registradas en el historial médico.',
          trend: patient.history.length > 2 ? 'up' : 'stable',
        },
      ],
      evolution: this.buildEvolutionSeries(patient),
      risks: this.buildRisks(patient),
      recommendations: this.buildRecommendations(patient),
      warning: 'La gemela digital ofrece análisis informativo y no sustituye la atención médica.',
    };
  }

  private calculateHealthScore(patient: Patient, riskLevel: PatientRiskLevel): number {
    let score = 88;

    if (patient.bmi >= 30) score -= 15;
    else if (patient.bmi >= 25) score -= 8;

    if (!patient.menstrualCycle.regular) score -= 6;
    if (patient.history.length > 1) score -= Math.min(patient.history.length * 2, 10);
    if (patient.age >= 40) score -= 5;
    if (patient.allergies.length > 1) score -= 3;

    if (riskLevel === 'medium') score -= 5;
    if (riskLevel === 'high') score -= 12;

    return Math.max(52, Math.min(96, score));
  }

  private describeState(score: number): string {
    if (score >= 85) return 'Estado general favorable';
    if (score >= 70) return 'Seguimiento preventivo recomendado';
    return 'Monitoreo cercano sugerido';
  }

  private buildEvolutionSeries(patient: Patient) {
    const baseScore = this.calculateHealthScore(patient, this.calculateRiskLevel(patient));
    return [
      { month: 'Ene', score: Math.max(50, baseScore - 7) },
      { month: 'Feb', score: Math.max(50, baseScore - 5) },
      { month: 'Mar', score: Math.max(50, baseScore - 3) },
      { month: 'Abr', score: Math.max(50, baseScore - 2) },
      { month: 'May', score: Math.max(50, baseScore - 1) },
      { month: 'Jun', score: baseScore },
    ];
  }

  private buildRisks(patient: Patient): string[] {
    const risks = [
      patient.bmi >= 25 ? 'Tendencia a sobrepeso que conviene vigilar.' : 'Peso dentro de un rango estable.',
      patient.menstrualCycle.regular ? 'Ciclo menstrual regular.' : 'Ciclo menstrual irregular para seguimiento.',
    ];

    if (patient.age >= 40) {
      risks.push('Recomendable reforzar controles preventivos por edad.');
    }

    return risks;
  }

  private buildRecommendations(patient: Patient): string[] {
    const recommendations = [
      'Mantener controles periódicos y registrar cambios relevantes.',
      'Priorizar descanso, hidratación y actividad física moderada.',
    ];

    if (patient.bmi >= 25) {
      recommendations.push('Reforzar hábitos alimentarios y seguimiento del IMC.');
    }

    if (!patient.menstrualCycle.regular) {
      recommendations.push('Registrar variaciones del ciclo para observación médica.');
    }

    return recommendations;
  }
}

export const patientsService = new PatientsService();