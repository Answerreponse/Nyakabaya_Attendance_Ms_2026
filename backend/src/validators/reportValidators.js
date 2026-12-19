import { param } from 'express-validator';

const yearParam = param('year')
  .isInt({ min: 1900, max: 2200 })
  .withMessage('Year must be between 1900 and 2200')
  .toInt();

const monthParam = param('month')
  .isInt({ min: 1, max: 12 })
  .withMessage('Month must be between 1 and 12')
  .toInt();

export const annualReportValidator = [yearParam];

export const memberReportValidator = [
  param('memberId').isInt({ min: 1 }).withMessage('A valid member is required').toInt(),
  yearParam,
];

export const monthlyReportValidator = [yearParam, monthParam];
