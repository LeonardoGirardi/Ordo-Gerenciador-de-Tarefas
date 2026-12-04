import { z } from 'zod';
import { passwordSchema } from '../auth/auth.schema';

export const updateNameSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
});

export const updatePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from the current one',
    path: ['newPassword'],
  });

export type UpdateNameInput = z.infer<typeof updateNameSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
