import { body, param, query } from 'express-validator';

export const createMemberValidator = [
  body('firstName').isString().trim().isLength({ min: 1, max: 80 }),
  body('lastName').isString().trim().isLength({ min: 1, max: 80 }),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Gender must be male, female or other'),
  body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 }),
  body('email').optional({ values: 'falsy' }).isEmail().normalizeEmail(),
  body('dateOfBirth').optional({ values: 'falsy' }).isISO8601().withMessage('Date of birth must be a valid date'),
  body('address').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 2000 }),
  body('status').optional().isIn(['active', 'inactive']),
];

export const updateMemberValidator = [
  param('id').isInt({ min: 1 }),
  body('firstName').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('lastName').optional().isString().trim().isLength({ min: 1, max: 80 }),
  body('gender').optional().isIn(['male', 'female', 'other']),
  body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 }),
  body('email').optional({ values: 'falsy' }).isEmail().normalizeEmail(),
  body('dateOfBirth').optional({ values: 'falsy' }).isISO8601(),
  body('address').optional({ values: 'falsy' }).isString().trim().isLength({ max: 255 }),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 2000 }),
  body('status').optional().isIn(['active', 'inactive']),
];

export const memberIdValidator = [param('id').isInt({ min: 1 })];

export const memberStatusValidator = [
  param('id').isInt({ min: 1 }),
  body('status').isIn(['active', 'inactive']).withMessage('Status must be active or inactive'),
];

export const listMembersValidator = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['active', 'inactive', 'all']),
  query('gender').optional().isIn(['male', 'female', 'other']),
  query('sortBy').optional().isIn(['created_at', 'first_name', 'last_name', 'member_code', 'registered_at']),
  query('sortOrder').optional().isIn(['asc', 'desc', 'ASC', 'DESC']),
];
