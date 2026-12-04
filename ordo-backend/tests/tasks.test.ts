import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, createTestUser, type TestUser } from './helpers';

const TODAY = '2026-03-15';

async function createTask(user: TestUser, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${user.accessToken}`)
    .send({ title: 'Write the report', description: 'Quarterly numbers', dueDate: TODAY, ...overrides })
    .expect(201);
  return res.body.task;
}

describe('task ownership', () => {
  let owner: TestUser;
  let intruder: TestUser;
  let taskId: number;

  beforeEach(async () => {
    owner = await createTestUser();
    intruder = await createTestUser();
    taskId = (await createTask(owner)).id;
  });

  it('does not list another user tasks', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${intruder.accessToken}`)
      .expect(200);

    expect(res.body.tasks).toHaveLength(0);
  });

  it('hides another user task behind a 404', async () => {
    await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${intruder.accessToken}`)
      .expect(404);
  });

  it('refuses to update another user task', async () => {
    await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${intruder.accessToken}`)
      .send({ status: 'completed' })
      .expect(404);
  });

  /**
   * This is the regression test for the original vulnerability: DELETE was
   * mounted without authentication and deleted by id alone.
   */
  it('refuses to delete another user task', async () => {
    await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${intruder.accessToken}`)
      .expect(404);

    await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(200);
  });

  it('refuses to delete without any token at all', async () => {
    await request(app).delete(`/api/tasks/${taskId}`).expect(401);

    await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(200);
  });

  it('lets the owner delete their own task', async () => {
    await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(204);

    await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(404);
  });
});

describe('every task route requires authentication', () => {
  const routes: [string, string][] = [
    ['get', '/api/tasks'],
    ['post', '/api/tasks'],
    ['get', '/api/tasks/1'],
    ['patch', '/api/tasks/1'],
    ['delete', '/api/tasks/1'],
  ];

  it.each(routes)('%s %s answers 401 anonymously', async (method, path) => {
    const res = await (request(app) as unknown as Record<string, (p: string) => request.Test>)[
      method
    ]!(path);
    expect(res.status).toBe(401);
  });
});

describe('task validation', () => {
  it('rejects an unknown status', async () => {
    const user = await createTestUser();
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ title: 'Valid title', dueDate: TODAY, status: 'definitely-not-a-status' })
      .expect(400);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a malformed date', async () => {
    const user = await createTestUser();
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({ title: 'Valid title', dueDate: '15/03/2026' })
      .expect(400);
  });

  it('rejects a non-numeric id', async () => {
    const user = await createTestUser();
    await request(app)
      .get('/api/tasks/not-a-number')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .expect(400);
  });

  it('rejects an empty update', async () => {
    const user = await createTestUser();
    const task = await createTask(user);
    await request(app)
      .patch(`/api/tasks/${task.id}`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({})
      .expect(400);
  });
});

describe('task updates', () => {
  it('persists every editable field, not only status', async () => {
    const user = await createTestUser();
    const task = await createTask(user);

    const res = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .set('Authorization', `Bearer ${user.accessToken}`)
      .send({
        title: 'Rewritten title',
        description: 'Rewritten description',
        status: 'in-progress',
        dueDate: '2026-04-01',
      })
      .expect(200);

    expect(res.body.task).toMatchObject({
      title: 'Rewritten title',
      description: 'Rewritten description',
      status: 'in-progress',
      dueDate: '2026-04-01',
    });
  });

  it('filters by date without shifting the day', async () => {
    const user = await createTestUser();
    await createTask(user, { dueDate: '2026-03-15' });
    await createTask(user, { dueDate: '2026-03-16', title: 'Another task' });

    const res = await request(app)
      .get('/api/tasks?date=2026-03-15')
      .set('Authorization', `Bearer ${user.accessToken}`)
      .expect(200);

    expect(res.body.tasks).toHaveLength(1);
    expect(res.body.tasks[0].dueDate).toBe('2026-03-15');
  });
});

describe('GET /api/health', () => {
  it('reports readiness including the database', async () => {
    const res = await request(app).get('/api/health/ready').expect(200);
    expect(res.body).toMatchObject({ status: 'ready', database: 'up' });
  });
});

describe('unknown routes', () => {
  it('answers a structured 404', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
