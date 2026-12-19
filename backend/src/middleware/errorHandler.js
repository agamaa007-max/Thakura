import multer from 'multer';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message:
          err.code === 'LIMIT_FILE_SIZE'
            ? `File exceeds the maximum allowed size of ${env.maxUploadMb}MB.`
            : err.message,
      },
    });
  }

  const status = err.status || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message =
    status >= 500 && env.nodeEnv === 'production' && code === 'INTERNAL_SERVER_ERROR'
      ? 'An unexpected server error occurred.'
      : err.message || 'An unexpected error occurred.';

  if (status >= 500 && code !== 'SERVICE_NOT_CONFIGURED') {
    console.error('[api-error]', code, err.message);
  }

  const payload = {
    error: {
      code,
      message,
    },
  };
  if (err.details !== undefined) payload.error.details = err.details;
  if (err.setupGuide !== undefined) payload.error.setupGuide = err.setupGuide;

  return res.status(status).json(payload);
}
