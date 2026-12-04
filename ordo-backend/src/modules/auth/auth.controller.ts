import type { Request, Response } from 'express';
import { AppError } from '../../shared/app-error';
import { requireUser } from '../../middleware/authenticate';
import { clearRefreshCookie, REFRESH_COOKIE_NAME, setRefreshCookie } from './auth.cookies';
import { authService } from './auth.service';
import type { LoginInput, RegisterInput } from './auth.schema';

function readRefreshCookie(req: Request): string | undefined {
  return (req.cookies as Record<string, string> | undefined)?.[REFRESH_COOKIE_NAME];
}

/**
 * Controllers do HTTP only: read the request, call a service, shape a
 * response. No SQL, no business rules. Declared as arrow properties so they
 * can be passed to the router without losing their binding.
 */
export const authController = {
  register: async (req: Request, res: Response): Promise<void> => {
    const user = await authService.register(req.body as RegisterInput);
    res.status(201).json({ user });
  },

  login: async (req: Request, res: Response): Promise<void> => {
    const { user, accessToken, refreshToken } = await authService.login(req.body as LoginInput);
    setRefreshCookie(res, refreshToken);
    res.status(200).json({ user, accessToken });
  },

  refresh: async (req: Request, res: Response): Promise<void> => {
    const presented = readRefreshCookie(req);
    if (!presented) {
      throw AppError.unauthorized('No refresh token provided');
    }

    try {
      const { user, accessToken, refreshToken } = await authService.refresh(presented);
      setRefreshCookie(res, refreshToken);
      res.status(200).json({ user, accessToken });
    } catch (error) {
      // The cookie is worthless now; stop the browser from resending it.
      clearRefreshCookie(res);
      throw error;
    }
  },

  logout: async (req: Request, res: Response): Promise<void> => {
    await authService.logout(readRefreshCookie(req));
    clearRefreshCookie(res);
    res.status(204).send();
  },

  me: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    res.status(200).json({ user: await authService.me(id) });
  },
};
