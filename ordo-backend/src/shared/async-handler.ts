import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Forwards rejected promises to the error middleware. Express 5 does this for
 * async handlers already; wrapping keeps the behaviour explicit and portable.
 */
export function asyncHandler<Req extends Request = Request>(
  handler: (req: Req, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void handler(req as Req, res, next).catch(next);
  };
}
