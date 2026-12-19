import { body } from 'express-validator';

export const loginValidator = [
  body('identifier')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Email or username is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

export const changePasswordValidator = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('New password must be between 8 and 72 characters')
    .matches(/[A-Za-z]/)
    .withMessage('New password must contain a letter')
    .matches(/[0-9]/)
    .withMessage('New password must contain a number'),
];

export const updateProfileValidator = [
  body('fullName').optional().isString().trim().isLength({ min: 2, max: 120 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('username')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 60 })
    .matches(/^[a-zA-Z0-9._-]+$/)
    .withMessage('Username may only contain letters, numbers, dots, dashes and underscores'),
];
