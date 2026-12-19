import { Router } from 'express';
import * as attendanceController from '../controllers/attendanceController.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSessionValidator,
  updateSessionValidator,
  sessionIdValidator,
  listSessionsValidator,
  bulkRecordsValidator,
  updateRecordValidator,
} from '../validators/attendanceValidators.js';

const router = Router();

router.use(authenticate);

router.get('/sessions', requirePermission('attendance.view'), listSessionsValidator, validate, attendanceController.listSessions);
router.post(
  '/sessions',
  requirePermission('attendance.create'),
  createSessionValidator,
  validate,
  attendanceController.createSession
);
router.get('/sessions/:id', requirePermission('attendance.view'), sessionIdValidator, validate, attendanceController.getSession);
router.put(
  '/sessions/:id',
  requirePermission('attendance.create'),
  updateSessionValidator,
  validate,
  attendanceController.updateSession
);
router.get(
  '/sessions/:id/records',
  requirePermission('attendance.view'),
  sessionIdValidator,
  validate,
  attendanceController.getSessionRecords
);
router.post(
  '/sessions/:id/records',
  requirePermission('attendance.record'),
  bulkRecordsValidator,
  validate,
  attendanceController.saveRecords
);
router.patch(
  '/sessions/:id/finalize',
  requirePermission('attendance.finalize'),
  sessionIdValidator,
  validate,
  attendanceController.finalizeSession
);
router.patch(
  '/sessions/:id/reopen',
  requirePermission('attendance.reopen'),
  sessionIdValidator,
  validate,
  attendanceController.reopenSession
);
router.put(
  '/records/:id',
  requirePermission('attendance.record'),
  updateRecordValidator,
  validate,
  attendanceController.updateRecord
);

export default router;
