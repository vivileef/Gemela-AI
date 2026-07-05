import { formatDate } from '@/lib/utils';
import type { AiReport } from '@/types';

export type ReportExportFormat = 'json' | 'csv' | 'txt';

function sanitizeFilename(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

function buildFilename(report: AiReport, extension: string): string {
  const datePart = new Date(report.createdAt).toISOString().slice(0, 10);
  const patientPart = sanitizeFilename(report.patientName) || 'paciente';
  return `reporte-${patientPart}-${datePart}.${extension}`;
}

function downloadBlob(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function escapeCsvValue(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

export function buildReportJson(report: AiReport): string {
  return JSON.stringify(report, null, 2);
}

export function buildReportCsv(report: AiReport): string {
  const rows = [
    ['campo', 'valor'],
    ['id', report.id],
    ['paciente', report.patientName],
    ['patient_id', report.patientId],
    ['fecha', formatDate(report.createdAt)],
    ['puntuacion_salud', String(report.healthScore)],
    ['proveedor', report.provider],
    ['resumen', report.summary],
    ['disclaimer', report.disclaimer],
    ...report.riskFactors.map((risk, index) => [`riesgo_${index + 1}`, risk]),
    ...report.recommendations.map((item, index) => [`recomendacion_${index + 1}`, item]),
  ];

  return rows.map(([field, value]) => `${escapeCsvValue(field)},${escapeCsvValue(value)}`).join('\n');
}

export function buildReportTxt(report: AiReport): string {
  const risks = report.riskFactors.map((risk) => `  - ${risk}`).join('\n') || '  - Sin factores registrados';
  const recommendations =
    report.recommendations.map((item) => `  - ${item}`).join('\n') || '  - Sin recomendaciones registradas';

  return [
    'GEMELAAI — REPORTE DE ANÁLISIS IA',
    '================================',
    '',
    `Paciente: ${report.patientName}`,
    `Fecha: ${formatDate(report.createdAt)}`,
    `Puntuación de salud: ${report.healthScore}/100`,
    `Proveedor IA: ${report.provider}`,
    '',
    'RESUMEN',
    '-------',
    report.summary,
    '',
    'FACTORES DE RIESGO',
    '------------------',
    risks,
    '',
    'RECOMENDACIONES',
    '---------------',
    recommendations,
    '',
    'AVISO LEGAL',
    '-----------',
    report.disclaimer,
  ].join('\n');
}

export function downloadReport(report: AiReport, format: ReportExportFormat): void {
  switch (format) {
    case 'json':
      downloadBlob(buildReportJson(report), 'application/json;charset=utf-8', buildFilename(report, 'json'));
      break;
    case 'csv':
      downloadBlob(buildReportCsv(report), 'text/csv;charset=utf-8', buildFilename(report, 'csv'));
      break;
    case 'txt':
      downloadBlob(buildReportTxt(report), 'text/plain;charset=utf-8', buildFilename(report, 'txt'));
      break;
  }
}
