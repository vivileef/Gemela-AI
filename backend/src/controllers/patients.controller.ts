import type { Request, Response } from 'express';
import type { PatientService } from '../services/patient.service';
import { recordExportFormatSchema, listWellnessLogsQuerySchema } from '../dto/patient.dto';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export class PatientsController {
  constructor(private readonly patientService: PatientService) {}

  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patients = await this.patientService.listPatients({
      userProfileId: req.auth.userProfileId,
      roles: req.auth.roles,
    });

    res.status(200).json({ data: patients });
  });

  detail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.getPatient(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      patientId,
    );

    res.status(200).json({ data: patient });
  });

  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patient = await this.patientService.createPatient(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      req.body,
    );

    res.status(201).json({
      message: 'Paciente registrado correctamente.',
      data: patient,
    });
  });

  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.updatePatient(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      patientId,
      req.body,
    );

    res.status(200).json({
      message: 'Paciente actualizado correctamente.',
      data: patient,
    });
  });

  remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    await this.patientService.deletePatient(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      patientId,
    );

    res.status(204).send();
  });

  addHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const patient = await this.patientService.addHistoryEntry(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      patientId,
      req.body,
    );

    res.status(201).json({
      message: 'Entrada de historial registrada.',
      data: patient,
    });
  });

  twinSummary = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const summary = await this.patientService.getTwinSummary(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      patientId,
    );

    res.status(200).json({ data: summary });
  });

  me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patient = await this.patientService.getSelfProfile({
      userProfileId: req.auth.userProfileId,
      roles: req.auth.roles,
    });

    res.status(200).json({ data: patient });
  });

  updateMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patient = await this.patientService.updateSelfProfile(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      req.body,
    );

    res.status(200).json({
      message: 'Perfil clínico actualizado correctamente.',
      data: patient,
    });
  });

  updateMyConsent = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patient = await this.patientService.updateSelfConsent(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      req.body,
    );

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

    const exported = await this.patientService.exportSelfRecord(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      parsedFormat.data,
    );

    res.setHeader('Content-Type', exported.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.status(200).send(exported.buffer);
  });

  listMyWellnessLogs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const parsedQuery = listWellnessLogsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new HttpError(400, 'Parámetros de consulta no válidos.');
    }

    const logs = await this.patientService.listMyWellnessLogs(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      parsedQuery.data,
    );

    res.status(200).json({ data: logs });
  });

  addMyWellnessLog = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const log = await this.patientService.addMyWellnessLog(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      req.body,
    );

    res.status(201).json({
      message: 'Registro de bienestar guardado.',
      data: log,
    });
  });

  listPatientWellnessLogs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
    }

    const patientId = Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId;
    const parsedQuery = listWellnessLogsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new HttpError(400, 'Parámetros de consulta no válidos.');
    }

    const logs = await this.patientService.listPatientWellnessLogs(
      { userProfileId: req.auth.userProfileId, roles: req.auth.roles },
      patientId,
      parsedQuery.data,
    );

    res.status(200).json({ data: logs });
  });
}
