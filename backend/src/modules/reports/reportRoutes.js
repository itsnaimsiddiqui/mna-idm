import { Router } from 'express';
import { getDashboardSummary, getAcademicReport } from './reportController.js';
import { authenticate } from '../../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard', getDashboardSummary);
router.get('/academic', getAcademicReport);

export default router;
