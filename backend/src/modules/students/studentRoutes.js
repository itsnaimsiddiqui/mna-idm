import { Router } from 'express';
import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  updateStudentStatus,
  uploadStudentPhoto,
  getFamilies,
  addGuardianToStudent
} from './studentController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { uploadPhoto } from '../../middlewares/upload.js';

const router = Router();

router.use(authenticate);

router.get('/', getStudents);
router.get('/families', getFamilies);
router.get('/:id', getStudentById);

router.post('/', authorize(['super_admin', 'admin', 'staff']), uploadPhoto.single('photo'), createStudent);
router.put('/:id', authorize(['super_admin', 'admin', 'staff']), updateStudent);
router.patch('/:id/status', authorize(['super_admin', 'admin', 'staff']), updateStudentStatus);
router.post('/:id/photo', authorize(['super_admin', 'admin', 'staff']), uploadPhoto.single('photo'), uploadStudentPhoto);
router.post('/:id/guardians', authorize(['super_admin', 'admin', 'staff']), addGuardianToStudent);

export default router;
