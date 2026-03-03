import type { FastifyPluginAsync } from 'fastify';
import type { Kysely } from 'kysely';
import type { Database } from '../../db/types.js';
import { TaskRepository } from '../../repositories/task.repository.js';
import { buildTaskHandlers } from './tasks.handlers.js';
import {
  createTaskBody,
  updateTaskBody,
  listTasksQuerystring,
  statusTransitionBody,
  idParams,
} from './tasks.schemas.js';

const tasksRoute: FastifyPluginAsync<{ db: Kysely<Database> }> = async (fastify, opts) => {
  const repo = new TaskRepository(opts.db);
  const handlers = buildTaskHandlers(repo);

  fastify.get('/', { schema: { querystring: listTasksQuerystring } }, handlers.list);

  fastify.post('/', { schema: { body: createTaskBody } }, handlers.create);

  fastify.get('/:id', { schema: { params: idParams } }, handlers.getById);

  fastify.patch('/:id', { schema: { params: idParams, body: updateTaskBody } }, handlers.update);

  fastify.delete('/:id', { schema: { params: idParams } }, handlers.remove);

  fastify.post(
    '/:id/status',
    { schema: { params: idParams, body: statusTransitionBody } },
    handlers.transitionStatus,
  );
};

export default tasksRoute;
