import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authLimiter, registerLimiter } from '../../middleware/rate-limit';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../shared/async-handler';
import { authController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schema';

export const authRouter = Router();

authRouter.post(
  '/register',
  registerLimiter,
  validate('body', registerSchema),
  asyncHandler(authController.register),
);

authRouter.post(
  '/login',
  authLimiter,
  validate('body', loginSchema),
  asyncHandler(authController.login),
);

authRouter.post('/refresh', authLimiter, asyncHandler(authController.refresh));
authRouter.post('/logout', asyncHandler(authController.logout));
authRouter.get('/me', authenticate, asyncHandler(authController.me));
