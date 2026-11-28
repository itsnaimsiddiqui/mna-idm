import { Router } from 'express';
import {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  updateTeacherStatus,
  uploadTeacherPhoto,
  assignTeacherSubject,
  unassignTeacherSubject,
  assignTeacherClass,
  unassignTeacherClass,
  addTeacherCertificateDirect,
  addTeacherDisciplinaryDirect
} from './teacherController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { uploadPhoto, uploadCertificate } from '../../middlewares/upload.js';

const router = Router();

router.use(authenticate);

router.get('/', getTeachers);
router.get('/:id', getTeacherById);

router.post('/', authorize(['super_admin', 'admin']), uploadPhoto.single('photo'), createTeacher);
router.put('/:id', authorize(['super_admin', 'admin']), updateTeacher);
router.patch('/:id/status', authorize(['super_admin', 'admin']), updateTeacherStatus);
router.post('/:id/photo', authorize(['super_admin', 'admin']), uploadPhoto.single('photo'), uploadTeacherPhoto);

// Multi-class and multi-subject assignment routes
router.post('/:id/assign-subject', authorize(['super_admin', 'admin']), assignTeacherSubject);
router.delete('/:id/unassign-subject/:subjectId', authorize(['super_admin', 'admin']), unassignTeacherSubject);
router.post('/:id/assign-class', authorize(['super_admin', 'admin']), assignTeacherClass);
router.delete('/:id/unassign-class/:classId', authorize(['super_admin', 'admin']), unassignTeacherClass);

// Teacher certificates and disciplinary records
router.post('/:id/certificates', authorize(['super_admin', 'admin']), uploadCertificate.single('file'), addTeacherCertificateDirect);
router.post('/:id/disciplinary', authorize(['super_admin', 'admin']), addTeacherDisciplinaryDirect);

export default router;
