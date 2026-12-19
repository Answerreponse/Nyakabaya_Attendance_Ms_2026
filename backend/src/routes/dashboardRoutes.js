import { Router } from 'express';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getDashboardData } from '../controllers/dashboardController.js';
import { dashboardValidator } from '../validators/attendanceValidators.js';

const router = Router();

router.get(
  '/',
  authenticate,
  requirePermission('attendance.view'),
  dashboardValidator,
  validate,
  getDashboardData
);

export default router;
