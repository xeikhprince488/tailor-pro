import { Request, Response, NextFunction } from 'express';
import { dashboardService } from '../services/dashboard.service.js';

export async function getDashboardData(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await dashboardService.getDashboardData();
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}
