import config from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(_req, _res, next) {
  next(ApiError.notFound('The requested resource was not found'));
}

export function errorHandler(error, req, res, _next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let errors = error.errors || null;

  if (error.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'A record with the same unique value already exists';
    errors = [{ field: 'unique', message }];
  } else if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    statusCode = 409;
    message = 'This record is referenced by other data and cannot be removed';
  } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    message = 'A referenced record does not exist';
  } else if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file is too large' : 'Invalid upload';
  } else if (error instanceof Error && error.message.startsWith('Only JPEG, PNG, WEBP or GIF')) {
    statusCode = 400;
    message = 'Only JPEG, PNG, WEBP or GIF images are allowed';
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token is invalid or has expired';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON';
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl}`, error);
  }

  const payload = {
    success: false,
    message: statusCode >= 500 && config.env !== 'development' ? 'Internal server error' : message,
  };
  if (errors) payload.errors = errors;
  if (config.env === 'development' && statusCode >= 500) payload.stack = error.stack;

  res.status(statusCode).json(payload);
}

export default errorHandler;
