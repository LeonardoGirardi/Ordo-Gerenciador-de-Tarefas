import { query } from '../../db/pool';
import type { UserRecord } from './users.types';

/**
 * All SQL touching `users` lives here. Services never build queries, which
 * keeps parameterisation (and therefore SQL-injection safety) in one place.
 */
export const usersRepository = {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const { rows } = await query<UserRecord>(
      'SELECT * FROM users WHERE lower(email) = lower($1) LIMIT 1',
      [email],
    );
    return rows[0] ?? null;
  },

  async findById(id: number): Promise<UserRecord | null> {
    const { rows } = await query<UserRecord>('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async create(data: { name: string; email: string; passwordHash: string }): Promise<UserRecord> {
    const { rows } = await query<UserRecord>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.name, data.email, data.passwordHash],
    );
    // INSERT ... RETURNING always yields the row it just wrote.
    return rows[0]!;
  },

  async updateName(id: number, name: string): Promise<UserRecord | null> {
    const { rows } = await query<UserRecord>(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING *',
      [name, id],
    );
    return rows[0] ?? null;
  },

  async updatePasswordHash(id: number, passwordHash: string): Promise<void> {
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, id]);
  },
};
