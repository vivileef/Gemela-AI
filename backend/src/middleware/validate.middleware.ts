import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ZodError } from 'zod';
import { HttpError } from '../utils/http-error';

export const validateBody = (schema: ZodTypeAny) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new HttpError(400, 'Los datos enviados no son válidos.', {
            issues: error.issues,
          }),
        );
        return;
      }

      next(error);
    }
  };
};