import { Router } from 'express';
import * as auditController from '../controllers/auditController.js';
import { authenticate, requirePermission } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requirePermission('audit.view'));
router.get('/', auditController.listAuditLogs);

export default router;
