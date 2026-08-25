import { Router } from 'express';
import {
  getSetupStatus,
  createInitialAdmin,
  login,
  getCurrentUser,
  logout,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/setup-status', getSetupStatus);
router.post('/setup-admin', createInitialAdmin);
router.post('/login', login);
router.get('/me', authenticate, getCurrentUser);
router.post('/logout', logout);

export default router;
