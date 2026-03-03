import type { FastifyRequest, FastifyReply } from 'fastify';
import type { TaskRepository } from '../../repositories/task.repository.js';
import type {
  CreateTaskInput,
  UpdateTaskInput,
  TaskFilters,
  TaskStatus,
} from '../../domain/task.types.js';
import { isValidTransition } from '../../domain/task.transitions.js';
import { NotFoundError, InvalidTransitionError } from '../../errors/app.error.js';

type ListQuery = {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  tag?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
};

type IdParams = { id: string };

export function buildTaskHandlers(repo: TaskRepository) {
  return {
    async list(
      request: FastifyRequest<{ Querystring: ListQuery }>,
      reply: FastifyReply,
    ) {
      const q = request.query;
      const filters: TaskFilters = {
        status: q.status as TaskFilters['status'],
        priority: q.priority as TaskFilters['priority'],
        tag: q.tag,
        dueDateFrom: q.dueDateFrom,
        dueDateTo: q.dueDateTo,
        search: q.search,
        sortBy: q.sortBy as TaskFilters['sortBy'],
        sortOrder: q.sortOrder as TaskFilters['sortOrder'],
      };
      const pagination = {
        page: q.page ?? 1,
        limit: q.limit ?? 20,
      };
      const result = await repo.findAll(filters, pagination);
      return reply.send(result);
    },

    async create(
      request: FastifyRequest<{ Body: CreateTaskInput }>,
      reply: FastifyReply,
    ) {
      const task = await repo.create(request.body);
      return reply.status(201).header('Location', `/api/v1/tasks/${task.id}`).send({ data: task });
    },

    async getById(
      request: FastifyRequest<{ Params: IdParams }>,
      reply: FastifyReply,
    ) {
      const task = await repo.findById(request.params.id);
      if (!task) throw new NotFoundError(`Task '${request.params.id}' not found.`);
      return reply.send({ data: task });
    },

    async update(
      request: FastifyRequest<{ Params: IdParams; Body: UpdateTaskInput }>,
      reply: FastifyReply,
    ) {
      // If status change requested, validate transition
      if (request.body.status) {
        const current = await repo.findById(request.params.id);
        if (!current) throw new NotFoundError(`Task '${request.params.id}' not found.`);
        if (!isValidTransition(current.status, request.body.status as TaskStatus)) {
          throw new InvalidTransitionError(current.status, request.body.status);
        }
      }
      const task = await repo.update(request.params.id, request.body);
      if (!task) throw new NotFoundError(`Task '${request.params.id}' not found.`);
      return reply.send({ data: task });
    },

    async remove(
      request: FastifyRequest<{ Params: IdParams }>,
      reply: FastifyReply,
    ) {
      const deleted = await repo.delete(request.params.id);
      if (!deleted) throw new NotFoundError(`Task '${request.params.id}' not found.`);
      return reply.status(204).send();
    },

    async transitionStatus(
      request: FastifyRequest<{ Params: IdParams; Body: { status: string } }>,
      reply: FastifyReply,
    ) {
      const current = await repo.findById(request.params.id);
      if (!current) throw new NotFoundError(`Task '${request.params.id}' not found.`);
      const newStatus = request.body.status as TaskStatus;
      if (!isValidTransition(current.status, newStatus)) {
        throw new InvalidTransitionError(current.status, newStatus);
      }
      const task = await repo.update(request.params.id, { status: newStatus });
      if (!task) throw new NotFoundError(`Task '${request.params.id}' not found.`);
      return reply.send({ data: task });
    },
  };
}
