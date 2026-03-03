import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../../app.js';
import type { AppConfig } from '../../config.js';

const testConfig: AppConfig = {
  port: 3001,
  host: '127.0.0.1',
  nodeEnv: 'test',
  dbPath: ':memory:',
  apiKeys: ['test-api-key-12345'],
  logLevel: 'silent',
};

const AUTH = { 'x-api-key': 'test-api-key-12345' };

let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(async () => {
  app = await buildApp(testConfig);
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('POST /api/v1/tasks', () => {
  it('creates a task and returns 201', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Write tests', priority: 'high' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.data.title).toBe('Write tests');
    expect(body.data.priority).toBe('high');
    expect(body.data.status).toBe('todo');
    expect(body.data.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.headers.location).toContain(body.data.id);
  });

  it('returns 400 when title is missing', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { priority: 'low' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 401 without auth header', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      payload: { title: 'Unauthorized' },
    });
    expect(res.statusCode).toBe(401);
  });
});

describe('GET /api/v1/tasks', () => {
  it('returns paginated task list', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/tasks',
      headers: AUTH,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta).toHaveProperty('page');
    expect(body.meta).toHaveProperty('total');
    expect(body.meta).toHaveProperty('totalPages');
  });

  it('filters by status', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Status filter test' },
    });
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/tasks?status=todo',
      headers: AUTH,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.every((t: { status: string }) => t.status === 'todo')).toBe(true);
  });

  it('searches by keyword', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'UniqueSearchableName', description: 'desc' },
    });
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/tasks?search=UniqueSearchableName',
      headers: AUTH,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.some((t: { title: string }) => t.title === 'UniqueSearchableName')).toBe(true);
  });

  it('paginates correctly', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/tasks?page=1&limit=2',
      headers: AUTH,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeLessThanOrEqual(2);
    expect(body.meta.limit).toBe(2);
  });
});

describe('GET /api/v1/tasks/:id', () => {
  it('returns 404 for 00000000-0000-0000-0000-000000000001 task', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/tasks/00000000-0000-0000-0000-000000000000',
      headers: AUTH,
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('TASK_NOT_FOUND');
  });

  it('returns task for existing id', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Fetch me' },
    });
    const { data: created } = createRes.json();

    const res = await app.inject({
      method: 'GET',
      url: `/api/v1/tasks/${created.id}`,
      headers: AUTH,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.id).toBe(created.id);
  });
});

describe('PATCH /api/v1/tasks/:id', () => {
  it('partially updates a task', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Original Title', priority: 'low' },
    });
    const { data: created } = createRes.json();

    const res = await app.inject({
      method: 'PATCH',
      url: `/api/v1/tasks/${created.id}`,
      headers: AUTH,
      payload: { title: 'Updated Title' },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.title).toBe('Updated Title');
    expect(body.data.priority).toBe('low'); // unchanged
  });

  it('returns 404 for 00000000-0000-0000-0000-000000000001 task', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/v1/tasks/00000000-0000-0000-0000-000000000001',
      headers: AUTH,
      payload: { title: 'New' },
    });
    expect(res.statusCode).toBe(404);
  });
});

describe('DELETE /api/v1/tasks/:id', () => {
  it('deletes a task and returns 204', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Delete me' },
    });
    const { data: created } = createRes.json();

    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/api/v1/tasks/${created.id}`,
      headers: AUTH,
    });
    expect(deleteRes.statusCode).toBe(204);

    const getRes = await app.inject({
      method: 'GET',
      url: `/api/v1/tasks/${created.id}`,
      headers: AUTH,
    });
    expect(getRes.statusCode).toBe(404);
  });

  it('returns 404 for 00000000-0000-0000-0000-000000000001 task', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: '/api/v1/tasks/00000000-0000-0000-0000-000000000001',
      headers: AUTH,
    });
    expect(res.statusCode).toBe(404);
  });
});

describe('POST /api/v1/tasks/:id/status', () => {
  it('transitions status successfully', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Transition me' },
    });
    const { data: created } = createRes.json();

    const res = await app.inject({
      method: 'POST',
      url: `/api/v1/tasks/${created.id}/status`,
      headers: AUTH,
      payload: { status: 'in_progress' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.status).toBe('in_progress');
  });

  it('returns 422 for invalid transition', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks',
      headers: AUTH,
      payload: { title: 'Invalid transition' },
    });
    const { data: created } = createRes.json();

    const res = await app.inject({
      method: 'POST',
      url: `/api/v1/tasks/${created.id}/status`,
      headers: AUTH,
      payload: { status: 'done' }, // todo -> done is invalid
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('returns 404 for 00000000-0000-0000-0000-000000000001 task', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/tasks/00000000-0000-0000-0000-000000000001/status',
      headers: AUTH,
      payload: { status: 'done' },
    });
    expect(res.statusCode).toBe(404);
  });
});

describe('GET /health', () => {
  it('returns 200 without auth', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/health',
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe('ok');
  });
});
