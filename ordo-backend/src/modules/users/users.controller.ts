import type { Request, Response } from 'express';
import { requireUser } from '../../middleware/authenticate';
import { clearRefreshCookie } from '../auth/auth.cookies';
import { usersService } from './users.service';
import type { UpdateNameInput, UpdatePasswordInput } from './users.schema';

export const usersController = {
  updateName: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    const user = await usersService.updateName(id, req.body as UpdateNameInput);
    res.status(200).json({ user });
  },

  updatePassword: async (req: Request, res: Response): Promise<void> => {
    const { id } = requireUser(req);
    await usersService.updatePassword(id, req.body as UpdatePasswordInput);
    // Every refresh token was just revoked, this client's included.
    clearRefreshCookie(res);
    res.status(204).send();
  },
};
