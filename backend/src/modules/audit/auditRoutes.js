import { Router } from 'express';
import { getAuditLogs } from './auditService.js';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { apiResponse } from '../../utils/apiResponse.js';

const router = Router();

router.use(authenticate);
router.use(authorize(['super_admin', 'admin']));

router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, entityType, action } = req.query;
    const result = await getAuditLogs({
      page: Number(page),
      limit: Number(limit),
      entityType,
      action
    });

    return apiResponse.pagination(res, {
      message: 'Audit trail retrieved.',
      items: result.items,
      page,
      limit,
      total: result.total
    });
  } catch (error) {
    next(error);
  }
});

export default router;
