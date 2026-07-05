import { describe, expect, it } from 'vitest';
import { buildReportDocx, buildReportPdf, buildReportXlsx, buildReportsBulkXlsx } from '../services/report-export.service';

const sampleReport = {
  id: 'report-1',
  patientId: 'patient-1',
  patientName: 'María García',
  summary: 'Seguimiento estable con recomendaciones preventivas.',
  riskFactors: ['Ciclo irregular'],
  recommendations: ['Control ginecológico'],
  healthScore: 78,
  disclaimer: 'Este análisis no constituye un diagnóstico médico.',
  provider: 'openai',
  createdAt: '2026-07-04T12:00:00.000Z',
};

describe('report-export.service', () => {
  it('genera PDF como buffer no vacío', async () => {
    const buffer = await buildReportPdf(sampleReport);
    expect(buffer.length).toBeGreaterThan(500);
    expect(buffer.subarray(0, 4).toString()).toBe('%PDF');
  });

  it('genera DOCX como buffer no vacío', async () => {
    const buffer = await buildReportDocx(sampleReport);
    expect(buffer.length).toBeGreaterThan(1000);
  });

  it('genera XLSX individual y masivo', async () => {
    const single = await buildReportXlsx(sampleReport);
    const bulk = await buildReportsBulkXlsx([sampleReport, sampleReport]);

    expect(single.length).toBeGreaterThan(1000);
    expect(bulk.length).toBeGreaterThan(single.length);
  });
});
