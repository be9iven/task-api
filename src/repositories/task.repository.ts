import { randomUUID } from 'crypto';
import { sql, type Kysely } from 'kysely';
import type { Database } from '../db/types.js';
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  PaginationParams,
  PaginatedResult,
} from '../domain/task.types.js';

function rowToTask(row: {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  tags: string;
  created_at: string;
  updated_at: string;
}): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as Task['status'],
    priority: row.priority as Task['priority'],
    dueDate: row.due_date,
    tags: JSON.parse(row.tags) as string[],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class TaskRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(id: string): Promise<Task | undefined> {
    const row = await this.db
      .selectFrom('tasks')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row ? rowToTask(row) : undefined;
  }

  async findAll(
    filters: TaskFilters,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Task>> {
    let query = this.db.selectFrom('tasks').selectAll();
    let countQuery = this.db
      .selectFrom('tasks')
      .select((eb) => eb.fn.countAll<number>().as('count'));

    if (filters.status) {
      query = query.where('status', '=', filters.status);
      countQuery = countQuery.where('status', '=', filters.status);
    }
    if (filters.priority) {
      query = query.where('priority', '=', filters.priority);
      countQuery = countQuery.where('priority', '=', filters.priority);
    }
    if (filters.tag) {
      // Escape LIKE wildcards in tag, then match exact tag in JSON array
      const escapedTag = filters.tag.replace(/[%_\\]/g, '\\$&');
      const tagPattern = `%"${escapedTag}"%`;
      query = query.where('tags', 'like', tagPattern);
      countQuery = countQuery.where('tags', 'like', tagPattern);
    }
    if (filters.dueDateFrom) {
      query = query.where('due_date', '>=', filters.dueDateFrom);
      countQuery = countQuery.where('due_date', '>=', filters.dueDateFrom);
    }
    if (filters.dueDateTo) {
      query = query.where('due_date', '<=', filters.dueDateTo);
      countQuery = countQuery.where('due_date', '<=', filters.dueDateTo);
    }
    if (filters.search && filters.search.length >= 2) {
      const escapedSearch = filters.search.replace(/[%_\\]/g, '\\$&');
      const pattern = `%${escapedSearch}%`;
      query = query.where((eb) =>
        eb.or([
          eb('title', 'like', pattern),
          eb('description', 'like', pattern),
        ]),
      );
      countQuery = countQuery.where((eb) =>
        eb.or([
          eb('title', 'like', pattern),
          eb('description', 'like', pattern),
        ]),
      );
    }

    // Priority sort uses semantic order (low < medium < high < critical)
    const priorityOrder = `CASE priority WHEN 'low' THEN 1 WHEN 'medium' THEN 2 WHEN 'high' THEN 3 WHEN 'critical' THEN 4 ELSE 0 END`;
    const sortDir = filters.sortOrder === 'asc' ? 'asc' : 'desc';

    if (filters.sortBy === 'priority') {
      query = query
        .orderBy(sql.raw(priorityOrder), sortDir)
        .limit(pagination.limit)
        .offset((pagination.page - 1) * pagination.limit);
    } else {
      const sortColumn = (() => {
        switch (filters.sortBy) {
          case 'updatedAt': return 'updated_at' as const;
          case 'dueDate': return 'due_date' as const;
          default: return 'created_at' as const;
        }
      })();

      query = query
        .orderBy(sortColumn, sortDir)
        .limit(pagination.limit)
        .offset((pagination.page - 1) * pagination.limit);
    }

    const [rows, countResult] = await Promise.all([
      query.execute(),
      countQuery.executeTakeFirstOrThrow(),
    ]);

    const total = Number(countResult.count);
    return {
      data: rows.map(rowToTask),
      meta: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };
  }

  async create(input: CreateTaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const id = randomUUID();
    const row = {
      id,
      title: input.title,
      description: input.description ?? null,
      status: 'todo',
      priority: input.priority ?? 'medium',
      due_date: input.dueDate ?? null,
      tags: JSON.stringify(input.tags ?? []),
      created_at: now,
      updated_at: now,
    };

    await this.db.insertInto('tasks').values(row).execute();
    return rowToTask(row);
  }

  async update(id: string, input: UpdateTaskInput): Promise<Task | undefined> {
    const now = new Date().toISOString();
    const updates: Record<string, unknown> = { updated_at: now };

    if (input.title !== undefined) updates.title = input.title;
    if (input.description !== undefined) updates.description = input.description;
    if (input.priority !== undefined) updates.priority = input.priority;
    if (input.dueDate !== undefined) updates.due_date = input.dueDate;
    if (input.tags !== undefined) updates.tags = JSON.stringify(input.tags);
    if (input.status !== undefined) updates.status = input.status;

    await this.db
      .updateTable('tasks')
      .set(updates)
      .where('id', '=', id)
      .execute();

    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db
      .deleteFrom('tasks')
      .where('id', '=', id)
      .executeTakeFirst();
    return (result.numDeletedRows ?? BigInt(0)) > BigInt(0);
  }
}
