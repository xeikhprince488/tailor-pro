import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import { backupService } from '../services/backup.service.js';

export const getBackupStatus = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await backupService.getStatus();
    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
};

export const exportBackup = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await backupService.createBackupPackage();
    // Send file for download or return path info
    if (fs.existsSync(result.filePath)) {
      res.download(result.filePath, result.filename);
    } else {
      res.status(200).json({
        success: true,
        data: result,
      });
    }
  } catch (error) {
    next(error);
  }
};

export const validateBackup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let zipSource: string | Buffer = '';

    if (req.file) {
      zipSource = req.file.buffer || req.file.path;
    } else if (req.body?.filePath) {
      zipSource = req.body.filePath;
    } else if (req.body?.base64) {
      zipSource = Buffer.from(req.body.base64, 'base64');
    }

    if (!zipSource) {
      res.status(400).json({
        success: false,
        message: 'No backup file or path provided for validation',
      });
      return;
    }

    const validation = await backupService.validateBackupFile(zipSource);
    res.status(200).json({
      success: true,
      data: validation,
    });
  } catch (error) {
    next(error);
  }
};

export const restoreBackup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    let zipSource: string | Buffer = '';

    if (req.file) {
      zipSource = req.file.buffer || req.file.path;
    } else if (req.body?.filePath) {
      zipSource = req.body.filePath;
    } else if (req.body?.base64) {
      zipSource = Buffer.from(req.body.base64, 'base64');
    }

    if (!zipSource) {
      res.status(400).json({
        success: false,
        message: 'No backup file or path provided for restoration',
      });
      return;
    }

    const result = await backupService.restoreBackupPackage(zipSource);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
