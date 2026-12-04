import bcrypt from 'bcryptjs';
import { env } from '../../config/env';
import { AppError } from '../../shared/app-error';
import {
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiry,
  signAccessToken,
} from '../../shared/tokens';
import { usersRepository } from '../users/users.repository';
import { toPublicUser, type PublicUser } from '../users/users.types';
import { refreshTokenRepository } from './auth.repository';
import type { LoginInput, RegisterInput } from './auth.schema';

export interface SessionResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

/**
 * A bcrypt hash of a throwaway value. Comparing against it when the email is
 * unknown keeps login timing roughly constant, so the response time does not
 * reveal whether an account exists.
 */
const DUMMY_HASH = bcrypt.hashSync('timing-attack-mitigation', 10);

async function issueSession(userId: number, user: PublicUser): Promise<SessionResult> {
  const refreshToken = generateRefreshToken();
  await refreshTokenRepository.create({
    userId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshTokenExpiry(),
  });

  return { user, accessToken: signAccessToken(userId), refreshToken };
}

export const authService = {
  async register(input: RegisterInput): Promise<PublicUser> {
    const existing = await usersRepository.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
    const user = await usersRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    return toPublicUser(user);
  },

  async login(input: LoginInput): Promise<SessionResult> {
    const user = await usersRepository.findByEmail(input.email);
    const passwordMatches = await bcrypt.compare(input.password, user?.password_hash ?? DUMMY_HASH);

    // One message for both branches: do not leak which emails are registered.
    if (!user || !passwordMatches) {
      throw AppError.unauthorized('Invalid email or password');
    }

    return issueSession(Number(user.id), toPublicUser(user));
  },

  /**
   * Rotates the refresh token on every use. A stolen token is therefore usable
   * at most once, and the legitimate client's next refresh fails loudly.
   */
  async refresh(presentedToken: string): Promise<SessionResult> {
    const tokenHash = hashRefreshToken(presentedToken);
    const stored = await refreshTokenRepository.findUsableByHash(tokenHash);

    if (!stored) {
      throw AppError.unauthorized('Refresh token is invalid or expired');
    }

    const user = await usersRepository.findById(Number(stored.user_id));
    if (!user) {
      // The account was deleted while the session was alive.
      await refreshTokenRepository.revokeByHash(tokenHash);
      throw AppError.unauthorized('Refresh token is invalid or expired');
    }

    await refreshTokenRepository.revokeByHash(tokenHash);
    return issueSession(Number(user.id), toPublicUser(user));
  },

  async logout(presentedToken: string | undefined): Promise<void> {
    if (!presentedToken) return;
    await refreshTokenRepository.revokeByHash(hashRefreshToken(presentedToken));
  },

  async me(userId: number): Promise<PublicUser> {
    const user = await usersRepository.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found');
    }
    return toPublicUser(user);
  },
};
