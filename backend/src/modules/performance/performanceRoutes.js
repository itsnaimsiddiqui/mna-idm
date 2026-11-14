import { Router } from 'express';
import {
  getStudentAssessments,
  addStudentAssessment,
  addStudentCertificate,
  addStudentDisciplinary,
  addTeacherCertificate,
  addTeacherDisciplinary,
  getTeacherPerformanceOverview
} from './performanceController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { uploadCertificate } from '../../middlewares/upload.js';

const router = Router();

router.use(authenticate);

// Student assessments
router.get('/assessments', getStudentAssessments);
router.post('/assessments', authorize(['super_admin', 'admin', 'teacher']), addStudentAssessment);

// Student attachments & disciplinary
router.post('/students/certificate', authorize(['super_admin', 'admin', 'staff']), uploadCertificate.single('file'), addStudentCertificate);
router.post('/students/disciplinary', authorize(['super_admin', 'admin', 'staff']), addStudentDisciplinary);

// Teacher attachments, disciplinary & performance
router.get('/teachers/:teacher_id/overview', getTeacherPerformanceOverview);
router.post('/teachers/certificate', authorize(['super_admin', 'admin']), uploadCertificate.single('file'), addTeacherCertificate);
router.post('/teachers/disciplinary', authorize(['super_admin', 'admin']), addTeacherDisciplinary);

export default router;
