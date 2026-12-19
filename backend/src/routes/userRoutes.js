import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { uploadMemberPhoto } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createUserValidator,
  updateUserValidator,
  userIdValidator,
} from '../validators/userValidators.js';

const router = Router();

router.use(authenticate, requirePermission('users.manage'));

router.get('/roles', userController.listRoles);
router.get('/permissions', userController.listPermissions);

router.get('/', userController.listUsers);
router.post('/', uploadMemberPhoto, createUserValidator, validate, userController.createUser);
router.get('/:id', userIdValidator, validate, userController.getUser);
router.put('/:id', uploadMemberPhoto, updateUserValidator, validate, userController.updateUser);
router.delete('/:id', userIdValidator, validate, userController.deleteUser);

export default router;
