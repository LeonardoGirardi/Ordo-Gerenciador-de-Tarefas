import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';

export const app: Express = createApp();

export interface TestUser {
  id: number;
  email: string;
  password: string;
  accessToken: string;
  refreshCookie: string;
}

let counter = 0;

/** Registers and logs in a fresh user, returning usable credentials. */
export async function createTestUser(overrides: Partial<{ name: string; password: string }> = {}): Promise<TestUser> {
  counter += 1;
  const email = `user${counter}.${Date.now()}@example.com`;
  const password = overrides.password ?? 'correct horse battery';
  const name = overrides.name ?? `Test User ${counter}`;

  await request(app).post('/api/auth/register').send({ name, email, password }).expect(201);

  const login = await request(app).post('/api/auth/login').send({ email, password }).expect(200);

  const cookies = login.headers['set-cookie'] as unknown as string[] | undefined;
  const refreshCookie = cookies?.find((cookie) => cookie.startsWith('ordo_refresh_token=')) ?? '';

  return {
    id: login.body.user.id,
    email,
    password,
    accessToken: login.body.accessToken,
    refreshCookie,
  };
}

export function authHeader(user: TestUser): [string, string] {
  return ['Authorization', `Bearer ${user.accessToken}`];
}
