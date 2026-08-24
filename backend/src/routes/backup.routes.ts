import { Router } from 'express';
import {
  getBackupStatus,
  exportBackup,
  validateBackup,
  restoreBackup,
} from '../controllers/backup.controller.js';

const router = Router();

router.get('/status', getBackupStatus);
router.get('/export', exportBackup);
router.post('/export', exportBackup);
router.post('/validate', validateBackup);
router.post('/restore', restoreBackup);

export default router;
