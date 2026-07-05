import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

export interface ExportableReport {
  id: string;
  patientId: string;
  patientName: string;
  summary: string;
  riskFactors: string[];
  recommendations: string[];
  healthScore: number;
  disclaimer: string;
  provider: string;
  createdAt: string;
  versionLabel?: string;
}

export type ServerExportFormat = 'pdf' | 'xlsx' | 'docx';

const MIME_TYPES: Record<ServerExportFormat, string> = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const EXTENSIONS: Record<ServerExportFormat, string> = {
  pdf: 'pdf',
  xlsx: 'xlsx',
  docx: 'docx',
};

function formatDateLabel(value: string): string {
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

export function buildReportFilename(report: ExportableReport, format: ServerExportFormat): string {
  const datePart = new Date(report.createdAt).toISOString().slice(0, 10);
  const patientPart = sanitizeFilename(report.patientName) || 'paciente';
  const versionPart = report.versionLabel ? `-${sanitizeFilename(report.versionLabel)}` : '';
  return `reporte-${patientPart}${versionPart}-${datePart}.${EXTENSIONS[format]}`;
}

export function getExportMimeType(format: ServerExportFormat): string {
  return MIME_TYPES[format];
}

function bulletLines(items: string[], fallback: string): string[] {
  return items.length ? items.map((item) => `• ${item}`) : [fallback];
}

export async function buildReportPdf(report: ExportableReport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).fillColor('#5B21B6').text('GemelaAI', { continued: false });
    doc.moveDown(0.3);
    doc.fontSize(14).fillColor('#111827').text('Reporte de Análisis IA');
    if (report.versionLabel) {
      doc.fontSize(10).fillColor('#6B7280').text(report.versionLabel);
    }
    doc.moveDown();

    doc.fontSize(11).fillColor('#111827');
    doc.text(`Paciente: ${report.patientName}`);
    doc.text(`Fecha: ${formatDateLabel(report.createdAt)}`);
    doc.text(`Puntuación de salud: ${report.healthScore}/100`);
    doc.text(`Proveedor IA: ${report.provider}`);
    doc.moveDown();

    doc.fontSize(13).text('Resumen', { underline: true });
    doc.moveDown(0.4);
    doc.fontSize(11).text(report.summary, { align: 'justify' });
    doc.moveDown();

    doc.fontSize(13).text('Factores de riesgo', { underline: true });
    doc.moveDown(0.4);
    doc.fontSize(11);
    bulletLines(report.riskFactors, 'Sin factores registrados.').forEach((line) => doc.text(line));
    doc.moveDown();

    doc.fontSize(13).text('Recomendaciones', { underline: true });
    doc.moveDown(0.4);
    doc.fontSize(11);
    bulletLines(report.recommendations, 'Sin recomendaciones registradas.').forEach((line) => doc.text(line));
    doc.moveDown();

    doc.fontSize(13).fillColor('#B45309').text('Aviso legal', { underline: true });
    doc.moveDown(0.4);
    doc.fontSize(10).fillColor('#374151').text(report.disclaimer, { align: 'justify' });

    doc.end();
  });
}

export async function buildReportDocx(report: ExportableReport): Promise<Buffer> {
  const sections = [
    new Paragraph({
      text: 'GemelaAI — Reporte de Análisis IA',
      heading: HeadingLevel.HEADING_1,
    }),
    ...(report.versionLabel
      ? [new Paragraph({ children: [new TextRun({ text: report.versionLabel, italics: true })] })]
      : []),
    new Paragraph({ children: [new TextRun({ text: `Paciente: ${report.patientName}`, bold: true })] }),
    new Paragraph(`Fecha: ${formatDateLabel(report.createdAt)}`),
    new Paragraph(`Puntuación de salud: ${report.healthScore}/100`),
    new Paragraph(`Proveedor IA: ${report.provider}`),
    new Paragraph({ text: 'Resumen', heading: HeadingLevel.HEADING_2 }),
    new Paragraph(report.summary),
    new Paragraph({ text: 'Factores de riesgo', heading: HeadingLevel.HEADING_2 }),
    ...bulletLines(report.riskFactors, 'Sin factores registrados.').map((line) => new Paragraph(line)),
    new Paragraph({ text: 'Recomendaciones', heading: HeadingLevel.HEADING_2 }),
    ...bulletLines(report.recommendations, 'Sin recomendaciones registradas.').map((line) => new Paragraph(line)),
    new Paragraph({ text: 'Aviso legal', heading: HeadingLevel.HEADING_2 }),
    new Paragraph({ children: [new TextRun({ text: report.disclaimer, italics: true })] }),
  ];

  const document = new Document({
    sections: [{ children: sections }],
  });

  return Packer.toBuffer(document);
}

async function addReportSheet(workbook: ExcelJS.Workbook, report: ExportableReport, sheetName: string): Promise<void> {
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = [
    { header: 'Campo', key: 'field', width: 28 },
    { header: 'Valor', key: 'value', width: 80 },
  ];

  const rows = [
    { field: 'Paciente', value: report.patientName },
    { field: 'Fecha', value: formatDateLabel(report.createdAt) },
    { field: 'Puntuación de salud', value: `${report.healthScore}/100` },
    { field: 'Proveedor IA', value: report.provider },
    { field: 'Resumen', value: report.summary },
    ...report.riskFactors.map((risk, index) => ({ field: `Riesgo ${index + 1}`, value: risk })),
    ...report.recommendations.map((item, index) => ({ field: `Recomendación ${index + 1}`, value: item })),
    { field: 'Aviso legal', value: report.disclaimer },
  ];

  if (report.versionLabel) {
    rows.unshift({ field: 'Versión', value: report.versionLabel });
  }

  rows.forEach((row) => sheet.addRow(row));
  sheet.getRow(1).font = { bold: true };
}

export async function buildReportXlsx(report: ExportableReport): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'GemelaAI';
  await addReportSheet(workbook, report, 'Reporte');
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function buildReportsBulkXlsx(reports: ExportableReport[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'GemelaAI';

  const summary = workbook.addWorksheet('Resumen');
  summary.columns = [
    { header: 'Paciente', key: 'patientName', width: 24 },
    { header: 'Fecha', key: 'createdAt', width: 22 },
    { header: 'Puntuación', key: 'healthScore', width: 12 },
    { header: 'Proveedor', key: 'provider', width: 14 },
    { header: 'Resumen', key: 'summary', width: 60 },
    { header: 'Riesgos', key: 'riskCount', width: 10 },
    { header: 'Recomendaciones', key: 'recommendationCount', width: 16 },
  ];

  reports.forEach((report) => {
    summary.addRow({
      patientName: report.patientName,
      createdAt: formatDateLabel(report.createdAt),
      healthScore: report.healthScore,
      provider: report.provider,
      summary: report.summary,
      riskCount: report.riskFactors.length,
      recommendationCount: report.recommendations.length,
    });
  });

  summary.getRow(1).font = { bold: true };

  for (const [index, report] of reports.entries()) {
    const sheetName = `${index + 1}-${sanitizeFilename(report.patientName).slice(0, 20) || 'reporte'}`;
    await addReportSheet(workbook, report, sheetName);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function buildExportBuffer(
  report: ExportableReport,
  format: ServerExportFormat,
): Promise<Buffer> {
  switch (format) {
    case 'pdf':
      return buildReportPdf(report);
    case 'docx':
      return buildReportDocx(report);
    case 'xlsx':
      return buildReportXlsx(report);
    default:
      throw new Error(`Formato no soportado: ${format satisfies never}`);
  }
}
