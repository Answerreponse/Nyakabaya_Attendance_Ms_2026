import { body, param, query } from 'express-validator';

export const fineIdValidator = [param('id').isInt({ min: 1 }).withMessage('A valid fine is required').toInt()];

export const memberIdValidator = [
  param('memberId').isInt({ min: 1 }).withMessage('A valid member is required').toInt(),
];

export const listFinesValidator = [
  query('memberId').optional().isInt({ min: 1 }).toInt(),
  query('sessionId').optional().isInt({ min: 1 }).toInt(),
  query('year').optional().isInt({ min: 1900, max: 2200 }).toInt(),
  query('status').optional().isIn(['unpaid', 'paid', 'reversed', 'refunded']),
];

export const confirmPaymentValidator = [
  param('id').isInt({ min: 1 }).withMessage('A valid fine is required').toInt(),
  body('amount')
    .optional({ values: 'null' })
    .isFloat({ gt: 0 })
    .withMessage('The payment amount must be greater than zero')
    .toFloat(),
];

export const correctionValidator = [
  param('id').isInt({ min: 1 }).withMessage('A valid fine is required').toInt(),
  body('reason').isString().trim().isLength({ min: 3, max: 255 }).withMessage('A reason is required'),
];
