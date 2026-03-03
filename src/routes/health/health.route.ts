import type { FastifyPluginAsync } from 'fastify';
import type { Kysely } from 'kysely';
import type { Database } from '../../db/types.js';

const healthRoute: FastifyPluginAsync<{ db: Kysely<Database> }> = async (fastify, opts) => {
  fastify.get(
    '/',
    {
      config: { public: true },
    },
    async (_request, reply) => {
      try {
        await opts.db.selectFrom('tasks').select('id').limit(1).execute();
        return reply.send({
          status: 'ok',
          version: '1.0.0',
          timestamp: new Date().toISOString(),
        });
      } catch {
        return reply.status(503).send({
          status: 'error',
          timestamp: new Date().toISOString(),
        });
      }
    },
  );
};

export default healthRoute;
