import { Router } from 'express';
import {
  getAcademicLevels,
  getClasses,
  createClass,
  updateClass,
  getSubjects,
  createSubject,
  updateSubject,
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule
} from './academicController.js';
import { authenticate, authorize } from '../../middlewares/auth.js';

const router = Router();

router.use(authenticate);

// Academic levels
router.get('/levels', getAcademicLevels);

// Classes
router.get('/classes', getClasses);
router.post('/classes', authorize(['super_admin', 'admin']), createClass);
router.put('/classes/:id', authorize(['super_admin', 'admin']), updateClass);

// Subjects
router.get('/subjects', getSubjects);
router.post('/subjects', authorize(['super_admin', 'admin']), createSubject);
router.put('/subjects/:id', authorize(['super_admin', 'admin']), updateSubject);

// Schedules
router.get('/schedules', getSchedules);
router.post('/schedules', authorize(['super_admin', 'admin']), createSchedule);
router.put('/schedules/:id', authorize(['super_admin', 'admin']), updateSchedule);
router.delete('/schedules/:id', authorize(['super_admin', 'admin']), deleteSchedule);

export default router;
