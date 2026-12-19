import { Router } from 'express';
import * as memberController from '../controllers/memberController.js';
import { authenticate, requirePermission, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadMemberPhoto } from '../middleware/upload.js';
import {
  createMemberValidator,
  updateMemberValidator,
  memberIdValidator,
  memberStatusValidator,
  listMembersValidator,
} from '../validators/memberValidators.js';

const router = Router();

router.use(authenticate);

router.get('/options', requirePermission('members.view'), memberController.getMemberOptions);
router.get('/', requirePermission('members.view'), listMembersValidator, validate, memberController.listMembers);
router.post(
  '/',
  requirePermission('members.create'),
  uploadMemberPhoto,
  createMemberValidator,
  validate,
  memberController.createMember
);
router.get('/:id', requirePermission('members.view'), memberIdValidator, validate, memberController.getMember);
router.put(
  '/:id',
  requirePermission('members.update'),
  uploadMemberPhoto,
  updateMemberValidator,
  validate,
  memberController.updateMember
);
router.patch(
  '/:id/status',
  requirePermission('members.update'),
  memberStatusValidator,
  validate,
  memberController.updateMemberStatus
);
router.delete(
  '/:id',
  requireRole('administrator'),
  memberIdValidator,
  validate,
  memberController.deleteMember
);

export default router;
