import { body, param } from 'express-validator';

const passwordRules = body('password')
  .isString()
  .isLength({ min: 8, max: 72 })
  .withMessage('Password must be between 8 and 72 characters')
  .matches(/[A-Za-z]/)
  .withMessage('Password must contain a letter')
  .matches(/[0-9]/)
  .withMessage('Password must contain a number');

export const createUserValidator = [
  body('fullName').isString().trim().isLength({ min: 2, max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('username')
    .isString()
    .trim()
    .isLength({ min: 3, max: 60 })
    .matches(/^[a-zA-Z0-9._-]+$/)
    .withMessage('Username may only contain letters, numbers, dots, dashes and underscores'),
  passwordRules,
  body('roleId').isInt({ min: 1 }).withMessage('A valid role is required'),
  body('isActive').optional().isBoolean().toBoolean(),
];

export const updateUserValidator = [
  param('id').isInt({ min: 1 }),
  body('fullName').optional().isString().trim().isLength({ min: 2, max: 120 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('username')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 60 })
    .matches(/^[a-zA-Z0-9._-]+$/),
  body('password')
    .optional({ checkFalsy: true })
    .isString()
    .isLength({ min: 8, max: 72 })
    .matches(/[A-Za-z]/)
    .matches(/[0-9]/),
  body('roleId').optional().isInt({ min: 1 }),
  body('isActive').optional().isBoolean().toBoolean(),
];

export const userIdValidator = [param('id').isInt({ min: 1 })];
