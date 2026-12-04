import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pool } from './pool';
import { logger } from '../shared/logger';

const MIGRATIONS_DIR = join(__dirname, 'migrations');

// Any instance may boot first; the lock makes the race harmless.
const ADVISORY_LOCK_KEY = 4_815_162_342;

async function ensureMigrationsTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT        PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function appliedMigrations(): Promise<Set<string>> {
  const { rows } = await pool.query<{ name: string }>('SELECT name FROM schema_migrations');
  return new Set(rows.map((row) => row.name));
}

export async function runMigrations(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);

    await ensureMigrationsTable();
    const applied = await appliedMigrations();

    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

    const pending = files.filter((file) => !applied.has(file));
    if (pending.length === 0) {
      logger.info('Database schema is up to date');
      return;
    }

    for (const file of pending) {
      const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
      logger.info({ migration: file }, 'Applying migration');

      // Each migration is atomic: it either applies fully and is recorded, or
      // nothing changes.
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${(error as Error).message}`, { cause: error });
      }
    }

    logger.info({ count: pending.length }, 'Migrations applied');
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]).catch(() => undefined);
    client.release();
  }
}

// Allow `npm run migrate` as a standalone one-shot command.
if (require.main === module) {
  runMigrations()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((error) => {
      logger.error({ err: error }, 'Migration run failed');
      void pool.end().finally(() => process.exit(1));
    });
}
