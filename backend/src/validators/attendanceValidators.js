import { body, param, query } from 'express-validator';

export const createSessionValidator = [
  body('year').isInt({ min: 1900, max: 2200 }).withMessage('A valid year is required'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }),
];

export const updateSessionValidator = [
  param('id').isInt({ min: 1 }),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }),
];

export const sessionIdValidator = [param('id').isInt({ min: 1 })];

export const listSessionsValidator = [
  query('year').optional().isInt({ min: 1900, max: 2200 }),
  query('status').optional().isIn(['draft', 'in_progress', 'completed', 'all']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

export const dashboardValidator = [query('year').optional().isInt({ min: 1900, max: 2200 })];

export const recordValidator = [
  body('memberId').isInt({ min: 1 }).withMessage('A valid member is required'),
  body('status').isIn(['present', 'absent', 'excused']).withMessage('Status must be present, absent or excused'),
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }).withMessage('Reason must be 255 characters or fewer'),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }),
];

export const bulkRecordsValidator = [
  param('id').isInt({ min: 1 }),
  body('records').isArray({ min: 1, max: 1000 }).withMessage('Between 1 and 1000 attendance records are required'),
  body('records.*.memberId').isInt({ min: 1 }),
  body('records.*.status').isIn(['present', 'absent', 'excused']),
  body('records.*.reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }).withMessage('Reason must be 255 characters or fewer'),
  body('records.*.notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }),
];

export const updateRecordValidator = [
  param('id').isInt({ min: 1 }),
  body('status').optional().isIn(['present', 'absent', 'excused']),
  body('reason').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }).withMessage('Reason must be 255 characters or fewer'),
  body('notes').optional({ values: 'undefined' }).isString().trim().isLength({ max: 255 }),
];
