import { Router } from 'express';
import { getSettings, updateSettings, getSystemHealth } from './settingsController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';

const router = Router();

router.get('/health', getSystemHealth);
router.get('/', authenticate, getSettings);
router.put('/', authenticate, authorize(['super_admin', 'admin']), updateSettings);

export default router;
