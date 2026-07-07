import type { Request, Response } from 'express';
import type { PatientService } from '../services/patient.service';
import { recordExportFormatSchema, listWellnessLogsQuerySchema } from '../dto/patient.dto';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

function getPatientContext(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
  }

  return {
    userProfileId: req.auth.userProfileId,
    roles: req.auth.roles,
    email: req.auth.email,
  };
}

export class PatientsController {
  constructor(private readonly patientService: PatientService) {}

  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patients = await this.patientService.listPatients(getPatientContext(req));

    res.status(200).json({ data: patients });
  });

  detail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.getPatient(getPatientContext(req), patientId);

    res.status(200).json({ data: patient });
  });

  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patient = await this.patientService.createPatient(getPatientContext(req), req.body);

    res.status(201).json({
      message: 'Paciente registrado correctamente.',
      data: patient,
    });
  });

  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.updatePatient(getPatientContext(req), patientId, req.body);

    res.status(200).json({
      message: 'Paciente actualizado correctamente.',
      data: patient,
    });
  });

  remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    await this.patientService.deletePatient(getPatientContext(req), patientId);

    res.status(204).send();
  });

  addHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.addHistoryEntry(getPatientContext(req), patientId, req.body);

    res.status(201).json({
      message: 'Entrada de historial registrada.',
      data: patient,
    });
  });

  twinSummary = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const summary = await this.patientService.getTwinSummary(getPatientContext(req), patientId);

    res.status(200).json({ data: summary });
  });

  me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patient = await this.patientService.getSelfProfile(getPatientContext(req));

    res.status(200).json({ data: patient });
  });

  updateMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patient = await this.patientService.updateSelfProfile(getPatientContext(req), req.body);

    res.status(200).json({
      message: 'Perfil clínico actualizado correctamente.',
      data: patient,
    });
  });

  updateMyConsent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patient = await this.patientService.updateSelfConsent(getPatientContext(req), req.body);

    res.status(200).json({
      message: 'Consentimiento registrado correctamente.',
      data: patient,
    });
  });

  exportMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const formatInput = typeof req.query.format === 'string' ? req.query.format : 'pdf';
    const parsedFormat = recordExportFormatSchema.safeParse(formatInput);

    if (!parsedFormat.success) {
      throw new HttpError(400, 'Formato de exportación no válido. Usa json, pdf o xlsx.');
    }

    const exported = await this.patientService.exportSelfRecord(getPatientContext(req), parsedFormat.data);

    res.setHeader('Content-Type', exported.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.status(200).send(exported.buffer);
  });

  listMyWellnessLogs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const parsedQuery = listWellnessLogsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new HttpError(400, 'Parámetros de consulta no válidos.');
    }

    const logs = await this.patientService.listMyWellnessLogs(getPatientContext(req), parsedQuery.data);

    res.status(200).json({ data: logs });
  });

  addMyWellnessLog = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const log = await this.patientService.addMyWellnessLog(getPatientContext(req), req.body);

    res.status(201).json({
      message: 'Registro de bienestar guardado.',
      data: log,
    });
  });

  listPatientWellnessLogs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const parsedQuery = listWellnessLogsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new HttpError(400, 'Parámetros de consulta no válidos.');
    }

    const logs = await this.patientService.listPatientWellnessLogs(
      getPatientContext(req),
      patientId,
      parsedQuery.data,
    );

    res.status(200).json({ data: logs });
  });

  accept = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.acceptPatient(getPatientContext(req), patientId);

    res.status(200).json({
      message: 'Paciente aceptada correctamente.',
      data: patient,
    });
  });

  archive = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.archivePatient(getPatientContext(req), patientId);

    res.status(200).json({
      message: 'Paciente retirada de tu lista.',
      data: patient,
    });
  });

  restore = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.restorePatient(getPatientContext(req), patientId);

    res.status(200).json({
      message: 'Paciente restaurada en tu lista.',
      data: patient,
    });
  });
}
