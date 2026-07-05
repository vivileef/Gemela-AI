import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import type { CareTeamMemberDto, PatientDto } from '../dto/patient.dto';

export interface ExportableReportSummary {
  id: string;
  summary: string;
  healthScore: number;
  createdAt: string;
}

export interface ExportableMedicalRecord {
  patient: PatientDto;
  careTeam: CareTeamMemberDto | null;
  healthDataConsent: boolean;
  healthDataConsentAt: string | null;
  healthDataConsentVersion: string;
  reports: ExportableReportSummary[];
  exportedAt: string;
}

export type RecordExportFormat = 'json' | 'pdf' | 'xlsx';

const MIME_TYPES: Record<RecordExportFormat, string> = {
  json: 'application/json',
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const EXTENSIONS: Record<RecordExportFormat, string> = {
  json: 'json',
  pdf: 'pdf',
  xlsx: 'xlsx',
};

function formatDateLabel(value: string | null): string {
  if (!value) {
    return 'No registrado';
  }

  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function sanitizeFilename(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

export function buildRecordFilename(record: ExportableMedicalRecord, format: RecordExportFormat): string {
  const datePart = new Date(record.exportedAt).toISOString().slice(0, 10);
  const patientPart = sanitizeFilename(record.patient.fullName) || 'paciente';
  return `expediente-${patientPart}-${datePart}.${EXTENSIONS[format]}`;
}

export function getRecordExportMimeType(format: RecordExportFormat): string {
  return MIME_TYPES[format];
}

export function buildRecordJson(record: ExportableMedicalRecord): Buffer {
  return Buffer.from(JSON.stringify(record, null, 2), 'utf8');
}

export async function buildRecordPdf(record: ExportableMedicalRecord): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const { patient } = record;

    doc.fontSize(20).fillColor('#5B21B6').text('GemelaAI');
    doc.moveDown(0.3);
    doc.fontSize(14).fillColor('#111827').text('Expediente clínico');
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor('#374151');
    doc.text(`Paciente: ${patient.fullName}`);
    doc.text(`Exportado: ${formatDateLabel(record.exportedAt)}`);
    doc.text(`Consentimiento de datos: ${record.healthDataConsent ? 'Aceptado' : 'Pendiente'}`);
    if (record.healthDataConsentAt) {
      doc.text(`Fecha de consentimiento: ${formatDateLabel(record.healthDataConsentAt)}`);
    }

    if (record.careTeam) {
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor('#111827').text('Equipo médico');
      doc.fontSize(11).fillColor('#374151');
      doc.text(`${record.careTeam.name} (${record.careTeam.roleLabel})`);
      doc.text(record.careTeam.email);
    }

    doc.moveDown(0.5);
    doc.fontSize(12).fillColor('#111827').text('Datos clínicos');
    doc.fontSize(11).fillColor('#374151');
    doc.text(`Edad: ${patient.age}`);
    doc.text(`IMC: ${patient.bmi.toFixed(1)}`);
    doc.text(`Presión arterial: ${patient.bloodPressure}`);
    doc.text(`Riesgo: ${patient.riskLevel}`);
    doc.text(`Estado: ${patient.status}`);
    doc.text(`Medicamentos: ${patient.medications.join(', ') || 'Ninguno'}`);
    doc.text(`Alergias: ${patient.allergies.join(', ') || 'Ninguna'}`);
    doc.moveDown(0.3);
    doc.text('Antecedentes:');
    doc.text(patient.medicalHistorySummary, { width: 500 });
    doc.moveDown(0.3);
    doc.text('Observaciones:');
    doc.text(patient.observations || 'Sin observaciones', { width: 500 });

    doc.moveDown(0.5);
    doc.fontSize(12).fillColor('#111827').text('Historial médico');
    doc.fontSize(11).fillColor('#374151');
    if (patient.history.length) {
      patient.history.forEach((entry) => {
        doc.text(`• ${entry.date} · ${entry.title} (${entry.category})`);
        doc.text(entry.notes, { width: 480 });
        doc.moveDown(0.2);
      });
    } else {
      doc.text('Sin entradas registradas.');
    }

    doc.moveDown(0.5);
    doc.fontSize(12).fillColor('#111827').text('Reportes IA');
    doc.fontSize(11).fillColor('#374151');
    if (record.reports.length) {
      record.reports.forEach((report) => {
        doc.text(`• ${formatDateLabel(report.createdAt)} · ${report.healthScore}/100`);
        doc.text(report.summary, { width: 480 });
        doc.moveDown(0.2);
      });
    } else {
      doc.text('Sin reportes IA disponibles.');
    }

    doc.moveDown(0.8);
    doc.fontSize(9).fillColor('#6B7280').text(
      'Documento informativo generado por GemelaAI. No sustituye la atención médica profesional.',
      { width: 500 },
    );

    doc.end();
  });
}

export async function buildRecordXlsx(record: ExportableMedicalRecord): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'GemelaAI';
  const { patient } = record;

  const profileSheet = workbook.addWorksheet('Perfil');
  profileSheet.columns = [
    { header: 'Campo', key: 'field', width: 28 },
    { header: 'Valor', key: 'value', width: 80 },
  ];

  const profileRows = [
    { field: 'Nombre', value: patient.fullName },
    { field: 'Edad', value: String(patient.age) },
    { field: 'IMC', value: patient.bmi.toFixed(1) },
    { field: 'Presión arterial', value: patient.bloodPressure },
    { field: 'Riesgo', value: patient.riskLevel },
    { field: 'Estado', value: patient.status },
    { field: 'Medicamentos', value: patient.medications.join(', ') || 'Ninguno' },
    { field: 'Alergias', value: patient.allergies.join(', ') || 'Ninguna' },
    { field: 'Antecedentes', value: patient.medicalHistorySummary },
    { field: 'Observaciones', value: patient.observations },
    { field: 'Consentimiento', value: record.healthDataConsent ? 'Aceptado' : 'Pendiente' },
    { field: 'Versión consentimiento', value: record.healthDataConsentVersion },
    { field: 'Médico responsable', value: record.careTeam?.name ?? 'No asignado' },
    { field: 'Email médico', value: record.careTeam?.email ?? 'No disponible' },
    { field: 'Exportado', value: formatDateLabel(record.exportedAt) },
  ];

  profileRows.forEach((row) => profileSheet.addRow(row));
  profileSheet.getRow(1).font = { bold: true };

  const historySheet = workbook.addWorksheet('Historial');
  historySheet.columns = [
    { header: 'Fecha', key: 'date', width: 14 },
    { header: 'Categoría', key: 'category', width: 16 },
    { header: 'Título', key: 'title', width: 28 },
    { header: 'Notas', key: 'notes', width: 60 },
  ];
  patient.history.forEach((entry) => historySheet.addRow(entry));
  historySheet.getRow(1).font = { bold: true };

  const reportsSheet = workbook.addWorksheet('Reportes IA');
  reportsSheet.columns = [
    { header: 'Fecha', key: 'createdAt', width: 22 },
    { header: 'Puntuación', key: 'healthScore', width: 12 },
    { header: 'Resumen', key: 'summary', width: 80 },
  ];
  record.reports.forEach((report) => {
    reportsSheet.addRow({
      createdAt: formatDateLabel(report.createdAt),
      healthScore: report.healthScore,
      summary: report.summary,
    });
  });
  reportsSheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function buildRecordExportBuffer(
  record: ExportableMedicalRecord,
  format: RecordExportFormat,
): Promise<Buffer> {
  switch (format) {
    case 'json':
      return buildRecordJson(record);
    case 'pdf':
      return buildRecordPdf(record);
    case 'xlsx':
      return buildRecordXlsx(record);
    default:
      throw new Error(`Formato no soportado: ${format satisfies never}`);
  }
}
