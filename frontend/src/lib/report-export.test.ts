import { describe, expect, it } from 'vitest';
import { buildReportCsv, buildReportJson, buildReportTxt } from '@/lib/report-export';
import type { AiReport } from '@/types';

const sampleReport: AiReport = {
  id: 'report-1',
  patientId: 'patient-1',
  patientName: 'María García',
  summary: 'Seguimiento estable con recomendaciones preventivas.',
  riskFactors: ['Ciclo irregular', 'IMC elevado'],
  recommendations: ['Control ginecológico', 'Actividad física moderada'],
  healthScore: 78,
  disclaimer: 'Este análisis no constituye un diagnóstico médico.',
  provider: 'openai',
  createdAt: '2026-07-04T12:00:00.000Z',
};

describe('report-export', () => {
  it('genera JSON con los campos del reporte', () => {
    const json = buildReportJson(sampleReport);
    const parsed = JSON.parse(json) as AiReport;

    expect(parsed.patientName).toBe('María García');
    expect(parsed.healthScore).toBe(78);
    expect(parsed.riskFactors).toHaveLength(2);
  });

  it('genera CSV con cabecera y filas escapadas', () => {
    const csv = buildReportCsv(sampleReport);

    expect(csv).toContain('campo,valor');
    expect(csv).toContain('paciente,María García');
    expect(csv).toContain('riesgo_1,Ciclo irregular');
    expect(csv).toContain('recomendacion_2,Actividad física moderada');
  });

  it('genera TXT legible con secciones clínicas', () => {
    const txt = buildReportTxt(sampleReport);

    expect(txt).toContain('GEMELAAI — REPORTE DE ANÁLISIS IA');
    expect(txt).toContain('Paciente: María García');
    expect(txt).toContain('FACTORES DE RIESGO');
    expect(txt).toContain('AVISO LEGAL');
    expect(txt).toContain(sampleReport.disclaimer);
  });
});
