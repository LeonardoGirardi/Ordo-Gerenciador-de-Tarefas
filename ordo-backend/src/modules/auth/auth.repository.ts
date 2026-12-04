import { query } from '../../db/pool';

export interface RefreshTokenRecord {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
}

export const refreshTokenRepository = {
  async create(data: { userId: number; tokenHash: string; expiresAt: Date }): Promise<void> {
    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [data.userId, data.tokenHash, data.expiresAt],
    );
  },

  /** Returns the token only while it is unrevoked and unexpired. */
  async findUsableByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    const { rows } = await query<RefreshTokenRecord>(
      `SELECT * FROM refresh_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()
       LIMIT 1`,
      [tokenHash],
    );
    return rows[0] ?? null;
  },

  async revokeByHash(tokenHash: string): Promise<void> {
    await query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL',
      [tokenHash],
    );
  },

  /** Used on logout-everywhere and after a password change. */
  async revokeAllForUser(userId: number): Promise<void> {
    await query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
      [userId],
    );
  },

  async deleteExpired(): Promise<number> {
    const { rowCount } = await query(
      "DELETE FROM refresh_tokens WHERE expires_at < now() - INTERVAL '30 days'",
    );
    return rowCount ?? 0;
  },
};
