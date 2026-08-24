import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  // Handle custom application errors
  if (err instanceof AppError) {
    logger.warn(`AppError [${err.code}]: ${err.message}`, err.details);
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      details: err.details,
    });
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const formattedErrors: Record<string, string[]> = {};
    err.errors.forEach((e) => {
      const path = e.path.join('.') || 'body';
      if (!formattedErrors[path]) formattedErrors[path] = [];
      formattedErrors[path].push(e.message);
    });

    logger.warn('Validation error:', formattedErrors);
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please check input parameters.',
      code: ErrorCode.VALIDATION_ERROR,
      details: formattedErrors,
    });
  }

  // Handle Prisma errors
  if (err.code && typeof err.code === 'string' && err.code.startsWith('P')) {
    logger.error(`Prisma error [${err.code}]: ${err.message}`);

    if (err.code === 'P2002') {
      const target = err.meta?.target || 'field';
      return res.status(409).json({
        success: false,
        message: `A record with this ${target} already exists.`,
        code: ErrorCode.DUPLICATE_BUSINESS_NUMBER,
      });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Requested record was not found.',
        code: ErrorCode.DATABASE_ERROR,
      });
    }
  }

  // Fallback for unexpected internal errors
  logger.error('Unhandled internal server error:', err);
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : (err.message || 'Internal Server Error');

  return res.status(statusCode).json({
    success: false,
    message,
    code: ErrorCode.DATABASE_ERROR,
  });
}
