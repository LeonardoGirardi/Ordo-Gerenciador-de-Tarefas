import type { RequestHandler } from 'express';
import type { ZodSchema } from 'zod';

type RequestPart = 'body' | 'query' | 'params';

/**
 * Validates one part of the request and replaces it with the parsed result, so
 * handlers downstream receive typed, stripped, coerced data rather than
 * whatever the client happened to send.
 */
export function validate(part: RequestPart, schema: ZodSchema): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(result.error);
      return;
    }
    // `query` and `params` are getter-only in Express 5.
    Object.defineProperty(req, part, { value: result.data, writable: true, configurable: true });
    next();
  };
}
