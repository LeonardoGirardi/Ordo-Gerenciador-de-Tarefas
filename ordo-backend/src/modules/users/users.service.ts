import bcrypt from 'bcryptjs';
import { env } from '../../config/env';
import { AppError } from '../../shared/app-error';
import { refreshTokenRepository } from '../auth/auth.repository';
import { usersRepository } from './users.repository';
import { toPublicUser, type PublicUser } from './users.types';
import type { UpdateNameInput, UpdatePasswordInput } from './users.schema';

export const usersService = {
  async updateName(userId: number, input: UpdateNameInput): Promise<PublicUser> {
    const user = await usersRepository.updateName(userId, input.name);
    if (!user) {
      throw AppError.notFound('User not found');
    }
    return toPublicUser(user);
  },

  /**
   * Changing a password ends every other session. Without this, a stolen
   * refresh token survives the very action taken to lock the attacker out.
   */
  async updatePassword(userId: number, input: UpdatePasswordInput): Promise<void> {
    const user = await usersRepository.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found');
    }

    const matches = await bcrypt.compare(input.currentPassword, user.password_hash);
    if (!matches) {
      throw AppError.unauthorized('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, env.BCRYPT_ROUNDS);
    await usersRepository.updatePasswordHash(userId, passwordHash);
    await refreshTokenRepository.revokeAllForUser(userId);
  },
};
