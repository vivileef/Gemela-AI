import type { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { asyncHandler } from '../utils/async-handler';

export class HealthController {
  status = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    let database: 'ok' | 'error' = 'ok';

    const { error } = await supabaseAdmin.from('roles').select('id').limit(1);

    if (error) {
      database = 'error';
    }

    const isHealthy = database === 'ok';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ok' : 'degraded',
      service: 'gemela-ai-backend',
      checks: {
        database,
      },
      timestamp: new Date().toISOString(),
    });
  });
}