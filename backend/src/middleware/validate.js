import fs from 'node:fs';
import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

export function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});

  const errors = result.array({ onlyFirstError: true }).map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return next(ApiError.unprocessable('Validation failed', errors));
}

export default validate;
