import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../shared/async-handler';
import { usersController } from './users.controller';
import { updateNameSchema, updatePasswordSchema } from './users.schema';

export const usersRouter = Router();

// Everything below operates on the authenticated user, never on an id from
// the URL: there is no way to address somebody else's account.
usersRouter.use(authenticate);

usersRouter.patch(
  '/me',
  validate('body', updateNameSchema),
  asyncHandler(usersController.updateName),
);

usersRouter.patch(
  '/me/password',
  authLimiter,
  validate('body', updatePasswordSchema),
  asyncHandler(usersController.updatePassword),
);
