import { Router } from 'express';
import multer from 'multer';
import {
  getBackupStatus,
  exportBackup,
  validateBackup,
  restoreBackup,
} from '../controllers/backup.controller.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB limit
});

const router = Router();

router.get('/status', getBackupStatus);
router.get('/export', exportBackup);
router.post('/export', exportBackup);
router.post('/validate', upload.single('file'), validateBackup);
router.post('/restore', authenticate, requireRole('ADMIN'), upload.single('file'), restoreBackup);

export default router;
