import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createDatabase } from '../db/client.js';
import { TaskRepository } from './task.repository.js';
import type { Kysely } from 'kysely';
import type { Database } from '../db/types.js';

let db: Kysely<Database>;
let repo: TaskRepository;

beforeEach(() => {
  db = createDatabase(':memory:');
  repo = new TaskRepository(db);
});

afterEach(async () => {
  await db.destroy();
});

describe('TaskRepository.create', () => {
  it('creates a task with defaults', async () => {
    const task = await repo.create({ title: 'Test task' });
    expect(task.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(task.title).toBe('Test task');
    expect(task.status).toBe('todo');
    expect(task.priority).toBe('medium');
    expect(task.tags).toEqual([]);
    expect(task.description).toBeNull();
    expect(task.dueDate).toBeNull();
    expect(task.createdAt).toBeTruthy();
    expect(task.updatedAt).toBeTruthy();
  });

  it('creates a task with all fields', async () => {
    const task = await repo.create({
      title: 'Full task',
      description: 'A description',
      priority: 'high',
      dueDate: '2026-12-31',
      tags: ['work', 'urgent'],
    });
    expect(task.description).toBe('A description');
    expect(task.priority).toBe('high');
    expect(task.dueDate).toBe('2026-12-31');
    expect(task.tags).toEqual(['work', 'urgent']);
  });
});

describe('TaskRepository.findById', () => {
  it('returns undefined for non-existent task', async () => {
    const task = await repo.findById('non-existent-id');
    expect(task).toBeUndefined();
  });

  it('returns the task for a valid id', async () => {
    const created = await repo.create({ title: 'Find me' });
    const found = await repo.findById(created.id);
    expect(found).toBeDefined();
    expect(found!.id).toBe(created.id);
    expect(found!.title).toBe('Find me');
  });
});

describe('TaskRepository.findAll', () => {
  beforeEach(async () => {
    await repo.create({ title: 'Task 1', priority: 'low' });
    await repo.create({ title: 'Task 2', priority: 'high' });
    const t3 = await repo.create({ title: 'Task 3', priority: 'medium' });
    await repo.update(t3.id, { status: 'done' });
  });

  it('returns all tasks with pagination meta', async () => {
    const result = await repo.findAll({}, { page: 1, limit: 20 });
    expect(result.data).toHaveLength(3);
    expect(result.meta.total).toBe(3);
    expect(result.meta.page).toBe(1);
    expect(result.meta.totalPages).toBe(1);
  });

  it('filters by status', async () => {
    const result = await repo.findAll({ status: 'done' }, { page: 1, limit: 20 });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.status).toBe('done');
  });

  it('filters by priority', async () => {
    const result = await repo.findAll({ priority: 'high' }, { page: 1, limit: 20 });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.priority).toBe('high');
  });

  it('searches by title keyword', async () => {
    const result = await repo.findAll({ search: 'Task 2' }, { page: 1, limit: 20 });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.title).toBe('Task 2');
  });

  it('paginates correctly', async () => {
    const page1 = await repo.findAll({}, { page: 1, limit: 2 });
    const page2 = await repo.findAll({}, { page: 2, limit: 2 });
    expect(page1.data).toHaveLength(2);
    expect(page2.data).toHaveLength(1);
    expect(page1.meta.totalPages).toBe(2);
    expect(page1.meta.total).toBe(3);
  });
});

describe('TaskRepository.update', () => {
  it('partially updates a task', async () => {
    const created = await repo.create({ title: 'Original', priority: 'low' });
    const updated = await repo.update(created.id, { title: 'Updated' });
    expect(updated!.title).toBe('Updated');
    expect(updated!.priority).toBe('low'); // unchanged
  });

  it('returns undefined for non-existent task', async () => {
    const result = await repo.update('non-existent', { title: 'New' });
    expect(result).toBeUndefined();
  });
});

describe('TaskRepository.delete', () => {
  it('deletes an existing task', async () => {
    const created = await repo.create({ title: 'Delete me' });
    const deleted = await repo.delete(created.id);
    expect(deleted).toBe(true);
    expect(await repo.findById(created.id)).toBeUndefined();
  });

  it('returns false for non-existent task', async () => {
    const deleted = await repo.delete('non-existent');
    expect(deleted).toBe(false);
  });
});
