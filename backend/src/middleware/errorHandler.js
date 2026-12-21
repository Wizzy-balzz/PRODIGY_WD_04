import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError && !env.isProd) {
    console.error('[Error]', err);
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: `File exceeds maximum allowed size of ${env.upload.maxFileSizeMb}MB`,
      },
    });
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || (isServerError ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
      message: isServerError && env.isProd
        ? 'An unexpected error occurred'
        : err.message || 'Request failed',
      ...(err.details ? { details: err.details } : {}),
    },
  });
}
