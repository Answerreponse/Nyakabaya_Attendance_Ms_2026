import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter } from '../middleware/rateLimiters.js';
import { sensitiveActionLimiter } from '../middleware/rateLimiters.js';
import {
  loginValidator,
  changePasswordValidator,
  updateProfileValidator,
} from '../validators/authValidators.js';

const router = Router();

router.post('/login', loginLimiter, loginValidator, validate, authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);
router.get('/ping', authenticate, authController.ping);
router.post('/change-password', authenticate, sensitiveActionLimiter, changePasswordValidator, validate, authController.changePassword);
router.put('/profile', authenticate, sensitiveActionLimiter, updateProfileValidator, validate, authController.updateProfile);

export default router;
