import type { ClinicalDashboardSummaryDto } from '../dto/dashboard.dto';
import type { PatientRecord } from '../repositories/db.types';
import type { AiReportRepository } from '../repositories/ai-report.repository';
import type { DoctorArchivedPatientsRepository } from '../repositories/doctor-archived-patients.repository';
import type { PatientRepository } from '../repositories/patient.repository';
import { HttpError } from '../utils/http-error';

interface DashboardContext {
  userProfileId: string;
  roles: string[];
}

function parseDashboardDate(dateValue: string | Date): Date {
  if (dateValue instanceof Date) {
    return dateValue;
  }

  const [datePart] = dateValue.split('T');
  const [year, month, day] = datePart.split('-').map(Number);

  if (year && month && day) {
    return new Date(year, month - 1, day);
  }

  return new Date(dateValue);
}

function isSameMonth(dateValue: string | Date, comparisonDate: Date): boolean {
  const parsedDate = parseDashboardDate(dateValue);
  return (
    parsedDate.getMonth() === comparisonDate.getMonth() &&
    parsedDate.getFullYear() === comparisonDate.getFullYear()
  );
}

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function historyActivityLabel(category: string): string {
  return {
    consulta: 'Consulta registrada',
    laboratorio: 'Laboratorio registrado',
    tratamiento: 'Tratamiento registrado',
    observacion: 'Observacion registrada',
  }[category] ?? 'Actividad registrada';
}

export class DashboardService {
  constructor(
    private readonly patientRepository: PatientRepository,
    private readonly aiReportRepository: AiReportRepository,
    private readonly doctorArchivedPatientsRepository: DoctorArchivedPatientsRepository,
  ) {}

  async getClinicalSummary(context: DashboardContext): Promise<ClinicalDashboardSummaryDto> {
    if (!context.roles.includes('admin') && !context.roles.includes('medico')) {
      throw new HttpError(403, 'No tienes permisos para ver el dashboard clínico.');
    }

    const patients = await this.loadActivePatients(context);
    const patientNameById = new Map(patients.map((patient) => [patient.id, patient.fullName]));
    const [historyEntries, reports] = await Promise.all([
      this.patientRepository.findHistoryByPatientIds(patients.map((patient) => patient.id)),
      this.aiReportRepository.findManyByUserProfileId(context.userProfileId),
    ]);

    const now = new Date();
    const activePatients = patients;

    const newPatientsThisMonth = activePatients.filter((patient) =>
      isSameMonth(patient.createdAt, now),
    ).length;

    const highOrMediumRisks = activePatients.filter((patient) => patient.riskLevel !== 'low');
    const risksChangedThisMonth = highOrMediumRisks.filter((patient) =>
      isSameMonth(patient.updatedAt, now),
    ).length;

    const consultations = historyEntries.filter((entry) => entry.category === 'consulta');
    const consultationsThisMonth = consultations.filter((entry) => isSameMonth(entry.date, now)).length;
    const reportsThisMonth = reports.filter((report) => isSameMonth(report.createdAt, now)).length;

    return {
      stats: {
        patients: {
          total: activePatients.length,
          change: newPatientsThisMonth,
        },
        risks: {
          total: highOrMediumRisks.length,
          change: risksChangedThisMonth,
        },
        consultations: {
          total: consultations.length,
          change: consultationsThisMonth,
        },
        reports: {
          total: reports.length,
          change: reportsThisMonth,
        },
      },
      patientEvolution: this.buildPatientEvolution(activePatients),
      riskSummary: this.buildRiskSummary(activePatients),
      recentActivity: this.buildRecentActivity(activePatients, historyEntries, patientNameById, reports),
    };
  }

  private async loadActivePatients(context: DashboardContext): Promise<PatientRecord[]> {
    if (context.roles.includes('admin')) {
      return this.patientRepository.findManyAll();
    }

    const [ownedPatients, pendingPatients, archivedPatientIds] = await Promise.all([
      this.patientRepository.findManyByOwner(context.userProfileId),
      this.patientRepository.findManyPendingCareRequests(),
      this.doctorArchivedPatientsRepository.findPatientIdsByDoctor(context.userProfileId),
    ]);

    const archivedIds = new Set(archivedPatientIds);
    const ownedIds = new Set(ownedPatients.map((patient) => patient.id));

    return [
      ...pendingPatients.filter((patient) => !ownedIds.has(patient.id) && !archivedIds.has(patient.id)),
      ...ownedPatients.filter((patient) => !archivedIds.has(patient.id)),
    ];
  }

  private buildPatientEvolution(patients: PatientRecord[]): ClinicalDashboardSummaryDto['patientEvolution'] {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return {
        label: monthDate.toLocaleDateString('es-ES', { month: 'short' }),
        endDate: new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999),
      };
    });

    return months.map((month) => ({
      month: month.label.charAt(0).toUpperCase() + month.label.slice(1, 3),
      patients: patients.filter((patient) => parseDashboardDate(patient.createdAt) <= month.endDate).length,
    }));
  }

  private buildRiskSummary(patients: PatientRecord[]): ClinicalDashboardSummaryDto['riskSummary'] {
    const low = patients.filter((patient) => patient.riskLevel === 'low').length;
    const medium = patients.filter((patient) => patient.riskLevel === 'medium').length;
    const high = patients.filter((patient) => patient.riskLevel === 'high').length;
    const total = Math.max(patients.length, 1);

    return [
      { name: 'Bajo', value: Math.round((low / total) * 100), color: '#22C55E' },
      { name: 'Moderado', value: Math.round((medium / total) * 100), color: '#F59E0B' },
      { name: 'Alto', value: Math.round((high / total) * 100), color: '#EF4444' },
    ];
  }

  private buildRecentActivity(
    patients: PatientRecord[],
    historyEntries: Array<{
      id: string;
      patientId: string;
      date: string;
      category: string;
    }>,
    patientNameById: Map<string, string>,
    reports: Array<{
      id: string;
      patientName: string;
      createdAt: Date;
    }>,
  ): ClinicalDashboardSummaryDto['recentActivity'] {
    const patientEvents = patients.flatMap((patient) => {
      const createdEvent = {
        id: `patient-created-${patient.id}`,
        patientName: patient.fullName,
        activity: 'Paciente registrado',
        date: patient.createdAt.toISOString(),
        status: 'completed' as const,
      };

      if (patient.updatedAt.getTime() !== patient.createdAt.getTime()) {
        return [
          createdEvent,
          {
            id: `patient-updated-${patient.id}`,
            patientName: patient.fullName,
            activity: 'Ficha de paciente actualizada',
            date: patient.updatedAt.toISOString(),
            status: 'in_progress' as const,
          },
        ];
      }

      return [createdEvent];
    });

    const historyEvents = historyEntries.map((entry) => ({
      id: `history-${entry.id}`,
      patientName: patientNameById.get(entry.patientId) ?? 'Paciente',
      activity: historyActivityLabel(entry.category),
      date: entry.date,
      status: 'completed' as const,
    }));

    const reportEvents = reports.map((report) => ({
      id: `report-${report.id}`,
      patientName: report.patientName,
      activity: 'Reporte IA generado',
      date: report.createdAt.toISOString(),
      status: 'completed' as const,
    }));

    return [...patientEvents, ...historyEvents, ...reportEvents]
      .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime())
      .slice(0, 8);
  }
}
