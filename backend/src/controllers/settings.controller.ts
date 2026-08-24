import { Request, Response, NextFunction } from 'express';
import { settingsService } from '../services/settings.service.js';

export async function getSettings(_req: Request, res: Response, next: NextFunction) {
  try {
    const settings = await settingsService.getAllSettings();
    return res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
}

export async function updateSetting(req: Request, res: Response, next: NextFunction) {
  try {
    const { key, value, category } = req.body;
    const setting = await settingsService.updateSetting(key, value, category);
    return res.json({ success: true, data: setting });
  } catch (error) {
    next(error);
  }
}

export async function updateMultipleSettings(req: Request, res: Response, next: NextFunction) {
  try {
    const settings = req.body.settings || req.body;
    await settingsService.updateMultipleSettings(settings);
    return res.json({ success: true, message: 'Settings updated successfully' });
  } catch (error) {
    next(error);
  }
}
