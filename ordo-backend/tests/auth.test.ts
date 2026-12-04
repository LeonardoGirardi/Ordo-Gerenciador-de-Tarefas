import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, createTestUser } from './helpers';

describe('POST /api/auth/register', () => {
  it('creates an account and never returns the password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada Lovelace', email: 'ada@example.com', password: 'analytical engine' })
      .expect(201);

    expect(res.body.user).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com' });
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('rejects a weak password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'weak@example.com', password: 'short' })
      .expect(400);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate email regardless of casing', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'First', email: 'dupe@example.com', password: 'a decent password' })
      .expect(201);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Second', email: 'DUPE@example.com', password: 'another password' })
      .expect(409);

    expect(res.body.error.code).toBe('CONFLICT');
  });
});

describe('POST /api/auth/login', () => {
  it('returns an access token and sets an httpOnly refresh cookie', async () => {
    const user = await createTestUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(200);

    expect(res.body.accessToken).toBeTypeOf('string');

    const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.startsWith('ordo_refresh_token='),
    );
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('gives the same message for an unknown email and a wrong password', async () => {
    const user = await createTestUser();

    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever at all' })
      .expect(401);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'definitely not it' })
      .expect(401);

    expect(unknown.body.error.message).toBe(wrongPassword.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('requires a token', async () => {
    const res = await request(app).get('/api/auth/me').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a forged token', async () => {
    await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.real.token')
      .expect(401);
  });

  it('returns the authenticated user', async () => {
    const user = await createTestUser();
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .expect(200);

    expect(res.body.user.email).toBe(user.email);
  });
});

describe('refresh token rotation', () => {
  it('issues a new token pair and invalidates the presented one', async () => {
    const user = await createTestUser();

    const first = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', user.refreshCookie)
      .expect(200);

    expect(first.body.accessToken).toBeTypeOf('string');

    // Replaying the original cookie must fail now that it has rotated.
    await request(app).post('/api/auth/refresh').set('Cookie', user.refreshCookie).expect(401);
  });

  it('refuses to refresh without a cookie', async () => {
    await request(app).post('/api/auth/refresh').expect(401);
  });

  it('revokes the session on logout', async () => {
    const user = await createTestUser();
    await request(app).post('/api/auth/logout').set('Cookie', user.refreshCookie).expect(204);
    await request(app).post('/api/auth/refresh').set('Cookie', user.refreshCookie).expect(401);
  });
});

describe('PATCH /api/users/me/password', () => {
  it('rejects a wrong current password', async () => {
    const user = await createTestUser();
    await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ currentPassword: 'wrong one entirely', newPassword: 'a brand new password' })
      .expect(401);
  });

  it('changes the password and revokes every existing session', async () => {
    const user = await createTestUser();

    await request(app)
      .patch('/api/users/me/password')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ currentPassword: user.password, newPassword: 'a brand new password' })
      .expect(204);

    // The old refresh token must no longer work.
    await request(app).post('/api/auth/refresh').set('Cookie', user.refreshCookie).expect(401);

    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'a brand new password' })
      .expect(200);

    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(401);
  });
});

describe('malformed requests', () => {
  it('answers 413 for an oversized body rather than 500', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ name: 'x'.repeat(200_000), email: 'a@b.com', password: '12345678' }))
      .expect(413);

    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('answers 400 for invalid JSON rather than 500', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "a@b.com", "password": ')
      .expect(400);

    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});
