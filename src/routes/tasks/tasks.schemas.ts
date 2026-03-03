export const taskSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    title: { type: 'string' },
    description: { type: ['string', 'null'] },
    status: { type: 'string', enum: ['todo', 'in_progress', 'done', 'cancelled'] },
    priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
    dueDate: { type: ['string', 'null'] },
    tags: { type: 'array', items: { type: 'string' } },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
};

export const createTaskBody = {
  type: 'object',
  required: ['title'],
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 255 },
    description: { type: 'string', maxLength: 5000 },
    priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
    dueDate: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
    tags: { type: 'array', items: { type: 'string', maxLength: 50 }, maxItems: 10 },
  },
};

export const updateTaskBody = {
  type: 'object',
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 255 },
    description: { type: ['string', 'null'], maxLength: 5000 },
    priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
    dueDate: { type: ['string', 'null'], pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
    tags: { type: 'array', items: { type: 'string', maxLength: 50 }, maxItems: 10 },
    status: { type: 'string', enum: ['todo', 'in_progress', 'done', 'cancelled'] },
  },
};

export const listTasksQuerystring = {
  type: 'object',
  properties: {
    page: { type: 'integer', minimum: 1, default: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
    status: { type: 'string', enum: ['todo', 'in_progress', 'done', 'cancelled'] },
    priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
    tag: { type: 'string' },
    dueDateFrom: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
    dueDateTo: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
    search: { type: 'string', minLength: 2 },
    sortBy: { type: 'string', enum: ['createdAt', 'updatedAt', 'dueDate', 'priority'] },
    sortOrder: { type: 'string', enum: ['asc', 'desc'] },
  },
};

export const statusTransitionBody = {
  type: 'object',
  required: ['status'],
  properties: {
    status: { type: 'string', enum: ['todo', 'in_progress', 'done', 'cancelled'] },
  },
};

export const idParams = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { type: 'string', format: 'uuid' },
  },
};

export const errorSchema = {
  type: 'object',
  properties: {
    error: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
        details: { type: 'array', items: { type: 'object' } },
      },
    },
  },
};
