import type { Request, Response } from 'express';
import type { AiService } from '../ai/ai.service';
import { reportExportFormatSchema } from '../dto/ai.dto';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

function getAccessContext(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
  }

  return {
    userProfileId: req.auth.userProfileId,
    roles: req.auth.roles,
  };
}

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] : (value ?? '');
}

export class ReportsController {
  constructor(private readonly aiService: AiService) {}

  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const reports = await this.aiService.listReports(getAccessContext(req));

    res.status(200).json({
      data: reports,
    });
  });

  detail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const reportId = getParam(req.params.reportId);
    const report = await this.aiService.getReportById(getAccessContext(req), reportId);

    if (!report) {
      throw new HttpError(404, 'Reporte no encontrado.');
    }

    res.status(200).json({
      data: report,
    });
  });

  versions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const reportId = getParam(req.params.reportId);
    const versions = await this.aiService.listReportVersions(getAccessContext(req), reportId);

    res.status(200).json({
      data: versions,
    });
  });

  exportOne = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const reportId = getParam(req.params.reportId);
    const formatInput = typeof req.query.format === 'string' ? req.query.format : '';
    const parsedFormat = reportExportFormatSchema.safeParse(formatInput);

    if (!parsedFormat.success) {
      throw new HttpError(400, 'Formato de exportación no válido. Usa pdf, xlsx o docx.');
    }

    const versionId = typeof req.query.versionId === 'string' ? req.query.versionId : undefined;
    const exported = await this.aiService.exportReport(
      getAccessContext(req),
      reportId,
      parsedFormat.data,
      versionId,
    );

    res.setHeader('Content-Type', exported.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.status(200).send(exported.buffer);
  });

  exportAll = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const formatInput = typeof req.query.format === 'string' ? req.query.format : 'xlsx';
    const parsedFormat = reportExportFormatSchema.safeParse(formatInput);

    if (!parsedFormat.success) {
      throw new HttpError(400, 'Formato de exportación no válido. Usa xlsx.');
    }

    const exported = await this.aiService.exportAllReports(getAccessContext(req), parsedFormat.data);

    res.setHeader('Content-Type', exported.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.status(200).send(exported.buffer);
  });

  remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const reportId = getParam(req.params.reportId);
    await this.aiService.deleteReport(getAccessContext(req), reportId);

    res.status(204).send();
  });
}
