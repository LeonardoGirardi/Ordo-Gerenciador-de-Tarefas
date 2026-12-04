import type { CookieOptions, Response } from 'express';
import { env, isProduction } from '../../config/env';

export const REFRESH_COOKIE_NAME = 'ordo_refresh_token';

/**
 * The refresh token lives in an httpOnly cookie so that JavaScript — and
 * therefore any XSS payload — cannot read it. `sameSite: 'lax'` blocks the
 * cookie on cross-site POSTs, which is what makes CSRF impractical here.
 * The narrow `path` means it is only ever sent to the refresh/logout routes.
 */
function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, cookieOptions());
}

export function clearRefreshCookie(res: Response): void {
  const { maxAge: _maxAge, ...options } = cookieOptions();
  res.clearCookie(REFRESH_COOKIE_NAME, options);
}
