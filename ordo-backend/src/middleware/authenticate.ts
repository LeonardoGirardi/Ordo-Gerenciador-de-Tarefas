import type { RequestHandler } from 'express';
import { AppError } from '../shared/app-error';
import { verifyAccessToken } from '../shared/tokens';

/**
 * The only way a request becomes authenticated. Every protected route goes
 * through this; handlers then scope their queries by `req.user.id`.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    next(AppError.unauthorized('Missing Bearer token'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(AppError.unauthorized('Missing Bearer token'));
    return;
  }

  try {
    req.user = { id: verifyAccessToken(token) };
    next();
  } catch (error) {
    next(error);
  }
};

/** Narrows `req.user` for handlers mounted behind `authenticate`. */
export function requireUser(req: { user?: { id: number } }): { id: number } {
  if (!req.user) {
    // Reaching here means a route was mounted without `authenticate`.
    throw new AppError(500, 'INTERNAL_ERROR', 'Route is missing authentication middleware');
  }
  return req.user;
}
