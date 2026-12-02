import { errorResponse } from '../utils/response.js';

/**
 * Middleware untuk menangani request ke endpoint yang tidak terdaftar (404 Not Found)
 */
export const notFoundHandler = (req, res, next) => {
  return errorResponse(res, 404, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan pada server.`);
};

/**
 * Centralized Global Error Handler Middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error('[Unhandled Error]', err);

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Terjadi kesalahan internal pada server.';

  // Jangan bocorkan stack trace pada production
  const isDevelopment = process.env.NODE_ENV !== 'production';

  return res.status(statusCode).json({
    success: false,
    message,
    ...(isDevelopment && { stack: err.stack }),
  });
};

export default {
  notFoundHandler,
  errorHandler,
};
