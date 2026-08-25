import { Request, Response, NextFunction } from 'express';
import { settingsService } from '../services/settings.service.js';

export async function getSettings(_req: Request, res: Response, next: NextFunction) {
  try {
    const settings = await settingsService.getSettings();
    return res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await settingsService.updateSettings(req.body);
    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Settings saved successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function resetSettings(_req: Request, res: Response, next: NextFunction) {
  try {
    const defaults = await settingsService.resetToDefaults();
    return res.status(200).json({
      success: true,
      data: defaults,
      message: 'Settings reset to factory defaults',
    });
  } catch (error) {
    next(error);
  }
}
