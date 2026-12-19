import { body } from 'express-validator';

export const updateSettingsValidator = [
  body('settings').isObject().withMessage('Settings must be an object'),
  body('settings.system_name').optional().isString().trim().isLength({ min: 1, max: 120 }),
  body('settings.default_language').optional().isIn(['en', 'fr', 'rw']),
  body('settings.default_theme').optional().isIn(['light', 'dark', 'system']),
  body('settings.current_attendance_year').optional().isInt({ min: 2024, max: 2050 }),
  body('settings.allow_draft_attendance').optional().isIn(['true', 'false', true, false]),
  body('settings.require_notes_for_absence').optional().isIn(['true', 'false', true, false]),
  body('settings.allow_member_self_registration').optional().isIn(['true', 'false', true, false]),
];
