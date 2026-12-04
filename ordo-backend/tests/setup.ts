import { afterAll, beforeEach } from 'vitest';
import { pool } from '../src/db/pool';

beforeEach(async () => {
  // A clean slate per test, cheaper and clearer than rolling back
  // transactions around supertest calls.
  await pool.query('TRUNCATE TABLE refresh_tokens, tasks, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});
