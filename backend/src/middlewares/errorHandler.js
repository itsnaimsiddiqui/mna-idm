import { logger } from '../utils/logger.js';
import { apiResponse } from '../utils/apiResponse.js';

export const errorHandler = (err, req, res, next) => {
  logger.error(`Unhandled Error [${req.method} ${req.url}]:`, err);

  // Multer file upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return apiResponse.error(res, {
      message: 'Uploaded file exceeds the maximum allowed size (10MB limit).',
      statusCode: 400
    });
  }

  if (err.name === 'MulterError') {
    return apiResponse.error(res, {
      message: `File upload error: ${err.message}`,
      statusCode: 400
    });
  }

  // Zod validation errors
  if (err.name === 'ZodError') {
    return apiResponse.error(res, {
      message: 'Validation failed on submitted fields.',
      error: err.errors ? err.errors.map(e => ({ field: e.path.join('.'), message: e.message })) : err.message,
      statusCode: 422
    });
  }

  // SQL duplicate entry error
  if (err.code === 'ER_DUP_ENTRY') {
    return apiResponse.error(res, {
      message: 'A record with this identifier, code, or email already exists in the system.',
      statusCode: 409
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'An unexpected internal server error occurred.';

  return apiResponse.error(res, {
    message,
    statusCode,
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};
