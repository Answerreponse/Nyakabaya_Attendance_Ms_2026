import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  annualReportValidator,
  memberReportValidator,
  monthlyReportValidator,
} from '../validators/reportValidators.js';

const router = Router();

router.use(authenticate, requirePermission('reports.view'));

router.get('/annual/:year', annualReportValidator, validate, reportController.getAnnualReport);
router.get('/member/:memberId/:year', memberReportValidator, validate, reportController.getMemberReport);
router.get('/monthly/:year/:month', monthlyReportValidator, validate, reportController.getMonthlyReport);

export default router;
