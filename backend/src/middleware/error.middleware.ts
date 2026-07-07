import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ArchiveTableUnavailableError } from '../repositories/doctor-archived-patients.repository';
import { HttpError } from '../utils/http-error';

export const errorMiddleware = (error: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: 'Los datos enviados no son válidos.',
      issues: error.issues,
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      message: error.message,
      details: error.details,
    });
    return;
  }

  if (error instanceof ArchiveTableUnavailableError) {
    res.status(503).json({
      message: error.message,
    });
    return;
  }

  if (typeof error === 'object' && error !== null && 'code' in error && (error as { code?: string }).code === 'P2002') {
    res.status(409).json({
      message: 'Ya existe un registro con esos datos.',
    });
    return;
  }

  console.error(error);

  res.status(500).json({
    message: 'Error interno del servidor.',
  });
};