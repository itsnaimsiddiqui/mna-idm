import { Router } from 'express';
import {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  updateTeacherStatus,
  uploadTeacherPhoto
} from './teacherController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { uploadPhoto } from '../../middlewares/upload.js';

const router = Router();

router.use(authenticate);

router.get('/', getTeachers);
router.get('/:id', getTeacherById);

router.post('/', authorize(['super_admin', 'admin']), uploadPhoto.single('photo'), createTeacher);
router.put('/:id', authorize(['super_admin', 'admin']), updateTeacher);
router.patch('/:id/status', authorize(['super_admin', 'admin']), updateTeacherStatus);
router.post('/:id/photo', authorize(['super_admin', 'admin']), uploadPhoto.single('photo'), uploadTeacherPhoto);

export default router;
