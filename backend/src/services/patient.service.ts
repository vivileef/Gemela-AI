import type {
  AddHistoryEntryInput,
  CreatePatientInput,
  DigitalTwinSummaryDto,
  PatientDto,
  PatientRiskLevel,
  PatientStatus,
  UpdatePatientInput,
} from '../dto/patient.dto';
import type { PatientAiInput } from '../dto/ai.dto';
import { HttpError } from '../utils/http-error';
import type { PatientRecord } from '../repositories/db.types';
import type { PatientRepository } from '../repositories/patient.repository';

interface PatientAccessContext {
  userProfileId: string;
  roles: string[];
}

export class PatientService {
  constructor(private readonly patientRepository: PatientRepository) {}

  async listPatients(context: PatientAccessContext): Promise<PatientDto[]> {
    const patients = context.roles.includes('admin')
      ? await this.patientRepository.findManyAll()
      : await this.patientRepository.findManyByOwner(context.userProfileId);

    return patients.map((patient) => this.mapToDto(patient));
  }

  async getPatient(context: PatientAccessContext, patientId: string): Promise<PatientDto> {
    const patient = await this.requireAccessiblePatient(context, patientId);
    return this.mapToDto(patient);
  }

  async createPatient(context: PatientAccessContext, input: CreatePatientInput): Promise<PatientDto> {
    const metrics = this.calculateMetrics(input, []);
    const patient = await this.patientRepository.create(context.userProfileId, {
      ...input,
      ...metrics,
    });

    return this.mapToDto(patient);
  }

  async updatePatient(context: PatientAccessContext, patientId: string, input: UpdatePatientInput): Promise<PatientDto> {
    const existing = await this.requireAccessiblePatient(context, patientId);
    const metrics = this.calculateMetrics(input, existing.history);
    const patient = await this.patientRepository.update(patientId, {
      ...input,
      ...metrics,
    });

    return this.mapToDto(patient);
  }

  async deletePatient(context: PatientAccessContext, patientId: string): Promise<void> {
    await this.requireAccessiblePatient(context, patientId);
    await this.patientRepository.delete(patientId);
  }

  async addHistoryEntry(
    context: PatientAccessContext,
    patientId: string,
    input: AddHistoryEntryInput,
  ): Promise<PatientDto> {
    await this.requireAccessiblePatient(context, patientId);
    await this.patientRepository.addHistoryEntry(patientId, input);

    const updated = await this.patientRepository.findById(patientId);

    if (!updated) {
      throw new HttpError(404, 'Paciente no encontrado.');
    }

    const metrics = this.calculateMetrics(
      {
        fullName: updated.fullName,
        age: updated.age,
        weightKg: updated.weightKg,
        heightCm: updated.heightCm,
        bloodPressure: updated.bloodPressure,
        medicalHistorySummary: updated.medicalHistorySummary,
        medications: updated.medications,
        allergies: updated.allergies,
        menstrualCycle: updated.menstrualCycle,
        pregnancies: updated.pregnancies,
        observations: updated.observations,
      },
      updated.history,
    );

    const patient = await this.patientRepository.update(patientId, {
      fullName: updated.fullName,
      age: updated.age,
      weightKg: updated.weightKg,
      heightCm: updated.heightCm,
      bloodPressure: updated.bloodPressure,
      medicalHistorySummary: updated.medicalHistorySummary,
      medications: updated.medications,
      allergies: updated.allergies,
      menstrualCycle: updated.menstrualCycle,
      pregnancies: updated.pregnancies,
      observations: updated.observations,
      ...metrics,
    });

    return this.mapToDto(patient);
  }

  async getTwinSummary(context: PatientAccessContext, patientId: string): Promise<DigitalTwinSummaryDto> {
    const patient = await this.requireAccessiblePatient(context, patientId);
    return this.buildTwinSummary(patient);
  }

  async getPatientForAnalysis(context: PatientAccessContext, patientId: string): Promise<PatientAiInput> {
    const patient = await this.requireAccessiblePatient(context, patientId);
    return this.mapToAiInput(patient);
  }

  private async requireAccessiblePatient(context: PatientAccessContext, patientId: string): Promise<PatientRecord> {
    const patient = await this.patientRepository.findById(patientId);

    if (!patient) {
      throw new HttpError(404, 'Paciente no encontrado.');
    }

    if (!context.roles.includes('admin') && patient.ownerUserProfileId !== context.userProfileId) {
      throw new HttpError(403, 'No tienes permisos para acceder a este paciente.');
    }

    return patient;
  }

  private calculateMetrics(
    input: CreatePatientInput,
    history: PatientRecord['history'],
  ): { bmi: number; riskLevel: PatientRiskLevel; status: PatientStatus } {
    const bmi = this.calculateBmi(input.weightKg, input.heightCm);
    const draft: Pick<PatientRecord, 'age' | 'bmi' | 'menstrualCycle' | 'medications' | 'history'> = {
      age: input.age,
      bmi,
      menstrualCycle: input.menstrualCycle,
      medications: input.medications,
      history,
    };
    const riskLevel = this.calculateRiskLevel(draft);
    const status = this.calculateStatus(riskLevel, history.length);

    return { bmi, riskLevel, status };
  }

  private calculateBmi(weightKg: number, heightCm: number): number {
    const heightM = heightCm / 100;
    return Number((weightKg / (heightM * heightM)).toFixed(1));
  }

  private calculateRiskLevel(patient: Pick<PatientRecord, 'age' | 'bmi' | 'menstrualCycle' | 'medications' | 'history'>): PatientRiskLevel {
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

  private calculateStatus(riskLevel: PatientRiskLevel, historyLength: number): PatientStatus {
    if (riskLevel === 'high') return 'attention';
    if (riskLevel === 'medium') return historyLength > 0 ? 'monitoring' : 'attention';
    return 'stable';
  }

  private buildTwinSummary(patient: PatientRecord): DigitalTwinSummaryDto {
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
      evolution: this.buildEvolutionSeries(patient, healthScore),
      risks: this.buildRisks(patient),
      recommendations: this.buildRecommendations(patient),
      warning: 'La gemela digital ofrece análisis informativo y no sustituye la atención médica.',
    };
  }

  private calculateHealthScore(patient: PatientRecord, riskLevel: PatientRiskLevel): number {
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

  private buildEvolutionSeries(patient: PatientRecord, baseScore: number) {
    return [
      { month: 'Ene', score: Math.max(50, baseScore - 7) },
      { month: 'Feb', score: Math.max(50, baseScore - 5) },
      { month: 'Mar', score: Math.max(50, baseScore - 3) },
      { month: 'Abr', score: Math.max(50, baseScore - 2) },
      { month: 'May', score: Math.max(50, baseScore - 1) },
      { month: 'Jun', score: baseScore },
    ];
  }

  private buildRisks(patient: PatientRecord): string[] {
    const risks = [
      patient.bmi >= 25 ? 'Tendencia a sobrepeso que conviene vigilar.' : 'Peso dentro de un rango estable.',
      patient.menstrualCycle.regular ? 'Ciclo menstrual regular.' : 'Ciclo menstrual irregular para seguimiento.',
    ];

    if (patient.age >= 40) {
      risks.push('Recomendable reforzar controles preventivos por edad.');
    }

    return risks;
  }

  private buildRecommendations(patient: PatientRecord): string[] {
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

  private mapToAiInput(patient: PatientRecord): PatientAiInput {
    return {
      id: patient.id,
      fullName: patient.fullName,
      age: patient.age,
      weightKg: patient.weightKg,
      heightCm: patient.heightCm,
      bmi: patient.bmi,
      bloodPressure: patient.bloodPressure,
      medicalHistorySummary: patient.medicalHistorySummary,
      medications: patient.medications,
      allergies: patient.allergies,
      menstrualCycle: patient.menstrualCycle,
      pregnancies: patient.pregnancies,
      observations: patient.observations,
    };
  }

  private mapToDto(patient: PatientRecord): PatientDto {
    return {
      id: patient.id,
      fullName: patient.fullName,
      age: patient.age,
      weightKg: patient.weightKg,
      heightCm: patient.heightCm,
      bmi: patient.bmi,
      bloodPressure: patient.bloodPressure,
      medicalHistorySummary: patient.medicalHistorySummary,
      medications: patient.medications,
      allergies: patient.allergies,
      menstrualCycle: patient.menstrualCycle,
      pregnancies: patient.pregnancies,
      observations: patient.observations,
      riskLevel: patient.riskLevel,
      status: patient.status,
      history: patient.history.map((entry) => ({
        id: entry.id,
        date: entry.date,
        category: entry.category as PatientDto['history'][number]['category'],
        title: entry.title,
        notes: entry.notes,
      })),
      createdAt: patient.createdAt.toISOString(),
      updatedAt: patient.updatedAt.toISOString(),
    };
  }
}
