import { Router } from 'express';
import * as fineController from '../controllers/fineController.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  confirmPaymentValidator,
  correctionValidator,
  fineIdValidator,
  listFinesValidator,
  memberIdValidator,
} from '../validators/fineValidators.js';

const router = Router();

router.use(authenticate, requirePermission('fines.view'));

router.get('/', listFinesValidator, validate, fineController.listFines);
router.post(
  '/process',
  requirePermission('fines.confirm'),
  validate,
  fineController.processFines
);
router.post(
  '/reset',
  requirePermission('fines.confirm'),
  fineController.resetFines
);
router.post(
  '/members/:memberId/confirm-payment',
  requirePermission('fines.confirm'),
  memberIdValidator,
  validate,
  fineController.confirmMemberPayments
);
router.get('/:id', fineIdValidator, validate, fineController.getFine);
router.get('/:id/history', fineIdValidator, validate, fineController.getFineHistory);
router.post(
  '/:id/confirm-payment',
  requirePermission('fines.confirm'),
  confirmPaymentValidator,
  validate,
  fineController.confirmPayment
);
router.post(
  '/:id/reverse',
  requirePermission('fines.confirm'),
  correctionValidator,
  validate,
  fineController.reverseFine
);
router.post(
  '/:id/reinstate',
  requirePermission('fines.confirm'),
  correctionValidator,
  validate,
  fineController.reinstateFine
);

export default router;
