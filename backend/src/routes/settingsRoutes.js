import { Router } from 'express';
import * as settingsController from '../controllers/settingsController.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateSettingsValidator } from '../validators/settingsValidators.js';

const router = Router();

router.get('/public', settingsController.getPublicSettingsData);

router.use(authenticate);

router.get('/', requirePermission('settings.view'), settingsController.getSettings);
router.put('/', requirePermission('settings.manage'), updateSettingsValidator, validate, settingsController.saveSettings);

export default router;
