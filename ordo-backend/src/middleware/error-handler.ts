import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/app-error';
import { isProduction } from '../config/env';
import { logger } from '../shared/logger';
import type { ErrorResponseBody } from '../shared/http';
import type { Request } from 'express';

/**
 * pino-http attaches `req.log`, but an error thrown by a middleware mounted
 * before it would leave that undefined; fall back to the root logger.
 */
function logFor(req: Request) {
  return req.log ?? logger;
}

interface BodyParserError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
}

function asBodyParserError(
  err: unknown,
): { status: number; body: ErrorResponseBody['error'] } | null {
  if (!(err instanceof Error)) return null;

  const candidate = err as BodyParserError;
  const status = candidate.status ?? candidate.statusCode;

  if (candidate.type === 'entity.too.large') {
    return {
      status: 413,
      body: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' },
    };
  }

  if (candidate.type === 'entity.parse.failed') {
    return {
      status: 400,
      body: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    };
  }

  // Anything else that already carries a 4xx status is a client error too.
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return { status, body: { code: 'BAD_REQUEST', message: 'Request could not be processed' } };
  }

  return null;
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
};

/**
 * The single place that turns a thrown error into a response. Unknown errors
 * are logged in full but reported generically: internal messages and stack
 * traces must never reach the client.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    const body: ErrorResponseBody = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request payload is invalid',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    };
    res.status(400).json(body);
    return;
  }

  if (err instanceof AppError) {
    // 4xx is the client's problem and routine; log it quietly.
    const log = logFor(req);
    if (err.statusCode >= 500) {
      log.error({ err, code: err.code }, err.message);
    } else {
      log.warn({ err, code: err.code }, err.message);
    }

    const body: ErrorResponseBody = {
      error: { code: err.code, message: err.message },
    };
    if (err.details !== undefined) {
      body.error.details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  // body-parser rejects malformed or oversized payloads with its own tagged
  // errors. Without this they fall through as 500s, which misreports a client
  // mistake as a server fault.
  const parserError = asBodyParserError(err);
  if (parserError) {
    logFor(req).warn({ err: parserError }, 'Rejected request body');
    const body: ErrorResponseBody = { error: parserError.body };
    res.status(parserError.status).json(body);
    return;
  }

  logFor(req).error({ err }, 'Unhandled error');

  const body: ErrorResponseBody = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  };
  if (!isProduction && err instanceof Error) {
    body.error.details = { name: err.name, message: err.message, stack: err.stack };
  }
  res.status(500).json(body);
};
