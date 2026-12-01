import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.status || err.statusCode || 500;
  const isServerFault = statusCode >= 500;

  // Log error server-side with structured logger (never leak to client)
  logger.error(err.message || 'InternalServerError', {
    method: req.method,
    path: req.originalUrl || req.url,
    status: statusCode,
    error: err.stack
  });

  // In production, mask internal server error details
  if (config.isProduction && isServerFault) {
    return res.status(500).json({
      error: 'Internal Server Error',
      details: ['An unexpected error occurred. Please try again later.']
    });
  }

  const errorTitle = err.error || err.name || 'InternalServerError';
  let details = [];

  if (Array.isArray(err.details)) {
    details = err.details;
  } else if (err.message) {
    details = [err.message];
  } else {
    details = ['An unexpected error occurred'];
  }

  res.status(statusCode).json({
    error: errorTitle,
    details
  });
};
