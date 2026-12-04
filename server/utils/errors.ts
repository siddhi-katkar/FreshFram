import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { logger } from '../config/logger.ts';
import { getEnv } from '../config/env.ts';

/** Wraps route handlers so sync throws and async rejections forward to errorHandler. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => unknown | Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly errors: FieldError[];

  constructor(statusCode: number, code: string, message: string, errors: FieldError[] = []) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, errors: FieldError[] = []) {
    super(400, 'VALIDATION_ERROR', message, errors);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required. Please sign in to continue.') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access denied.') {
    super(403, 'FORBIDDEN', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.') {
    super(404, 'NOT_FOUND', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, 'CONFLICT', message);
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests. Please wait a moment and try again.') {
    super(429, 'RATE_LIMITED', message);
  }
}

/** Handles unknown /api/* routes with consistent JSON 404 output. */
export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError('API endpoint not found.'));
}

/** Centralized Express error middleware returning uniform JSON error envelopes. */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = res.locals.requestId as string | undefined;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: err.message,
      code: err.code,
      ...(err.errors.length > 0 ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    const msg = 'Invalid JSON request body.';
    res.status(400).json({
      success: false,
      message: msg,
      error: msg,
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const errMsg = err instanceof Error ? err.message : 'Unexpected server error';
  logger.error('Unhandled API error', {
    requestId,
    method: req.method,
    path: req.originalUrl,
    error: errMsg,
  });

  const publicMessage = getEnv().isProduction
    ? 'An unexpected error occurred. Please try again.'
    : errMsg;

  res.status(500).json({
    success: false,
    message: publicMessage,
    error: publicMessage,
    code: 'INTERNAL_ERROR',
  });
}
