import { Request, Response } from 'express';
import { databaseService } from '../services/database.service.js';

export async function getHealth(_req: Request, res: Response) {
  try {
    const integrity = await databaseService.checkIntegrity();

    return res.status(200).json({
      success: true,
      message: 'Tailor Shop API is running',
      environment: process.env.NODE_ENV || 'development',
      database: {
        status: integrity.isHealthy ? 'healthy' : 'degraded',
        integrity: integrity.result,
        engine: 'SQLite (WAL Mode)',
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return res.status(200).json({
      success: true,
      message: 'Tailor Shop API is running',
      environment: process.env.NODE_ENV || 'development',
      database: {
        status: 'unhealthy',
        error: error.message || 'Database query error',
      },
      timestamp: new Date().toISOString(),
    });
  }
}
