import { Router } from 'express';
import { getSettings, updateSetting, updateMultipleSettings } from '../controllers/settings.controller.js';

const router = Router();

router.get('/', getSettings);
router.put('/', updateMultipleSettings);
router.put('/single', updateSetting);

export default router;
