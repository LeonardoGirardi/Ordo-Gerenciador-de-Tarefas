import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './app-error';

export interface AccessTokenPayload {
  sub: string;
}

export function signAccessToken(userId: number): string {
  return jwt.sign({ sub: String(userId) } satisfies AccessTokenPayload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions['expiresIn'],
    issuer: 'ordo-api',
    audience: 'ordo-web',
  });
}

export function verifyAccessToken(token: string): number {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'ordo-api',
      audience: 'ordo-web',
    });

    const sub = typeof decoded === 'string' ? undefined : decoded.sub;
    const userId = Number(sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw AppError.unauthorized('Malformed token subject');
    }
    return userId;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'TOKEN_EXPIRED', 'Access token has expired');
    }
    throw AppError.unauthorized('Invalid access token');
  }
}

/**
 * Refresh tokens are opaque random strings rather than JWTs: they are checked
 * against the database on every use, so they can be revoked immediately.
 */
export function generateRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function refreshTokenExpiry(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}
