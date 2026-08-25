import { Router } from 'express';
import { getSettings, updateSettings, resetSettings } from '../controllers/settings.controller.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', getSettings);
router.patch('/', authenticate, requireRole('ADMIN'), updateSettings);
router.put('/', authenticate, requireRole('ADMIN'), updateSettings);
router.post('/reset', authenticate, requireRole('ADMIN'), resetSettings);

export default router;
