import { runMigrations } from '../src/db/migrate';
import { pool } from '../src/db/pool';

/**
 * Brings the test database up to the current schema once per run. Vitest loads
 * this before any test file.
 *
 * The pool opened here is closed again before returning: global setup runs in
 * its own module registry, so these are not the connections the test files
 * use, and leaving them open keeps the Vite server from exiting.
 */
export default async function setup(): Promise<void> {
  try {
    await runMigrations();
    await pool.query('TRUNCATE TABLE refresh_tokens, tasks, users RESTART IDENTITY CASCADE');
  } finally {
    await pool.end();
  }
}
