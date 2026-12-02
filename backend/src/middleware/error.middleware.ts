import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError, sendError } from '../utils/apiResponse';
import { env } from '../config/env';

export function notFoundHandler(req: Request, res: Response) {
  return sendError(res, `Route ${req.method} ${req.originalUrl} not found`, 404, 'NOT_FOUND');
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.code, err.details);
  }

  if (err instanceof ZodError) {
    return sendError(
      res,
      'Validation failed',
      400,
      'VALIDATION_ERROR',
      err.errors.map((e) => ({ path: e.path.join('.'), message: e.message }))
    );
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, `File exceeds maximum allowed size (${env.MAX_UPLOAD_SIZE_MB}MB)`, 400, 'FILE_TOO_LARGE');
    }
    return sendError(res, err.message, 400, 'UPLOAD_ERROR');
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendError(res, 'A record with this unique value already exists', 409, 'DUPLICATE_RECORD');
    }
    if (err.code === 'P2025') {
      return sendError(res, 'Requested record was not found', 404, 'NOT_FOUND');
    }
    if (err.code === 'P2003') {
      return sendError(res, 'Referenced related record does not exist', 400, 'FOREIGN_KEY_VIOLATION');
    }
  }

  console.error('Unhandled API Error:', err);
  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred'
      : (err as Error)?.message || 'Internal server error';

  return sendError(res, message, 500, 'INTERNAL_SERVER_ERROR');
}
