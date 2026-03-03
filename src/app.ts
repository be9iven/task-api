import Fastify from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { AppConfig } from './config.js';
import { createDatabase } from './db/client.js';
import authPlugin from './plugins/auth.plugin.js';
import tasksRoute from './routes/tasks/tasks.route.js';
import healthRoute from './routes/health/health.route.js';
import { AppError } from './errors/app.error.js';

export async function buildApp(config: AppConfig) {
  const fastify = Fastify({
    logger: {
      level: config.logLevel,
    },
  });

  const db = createDatabase(config.dbPath);

  // Register OpenAPI
  await fastify.register(swagger, {
    openapi: {
      info: { title: 'Task Management API', version: '1.0.0', description: 'REST API for managing tasks' },
      components: {
        securitySchemes: {
          apiKey: {
            type: 'apiKey',
            name: 'x-api-key',
            in: 'header',
          },
        },
      },
      security: [{ apiKey: [] }],
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: '/docs',
  });

  // Register global error handler
  fastify.setErrorHandler((error: unknown, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({ error: error.toJSON() });
    }
    // Fastify validation errors
    const fastifyError = error as { validation?: Array<{ instancePath?: string; params?: { missingProperty?: string }; message?: string }> };
    if (fastifyError.validation) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed.',
          details: fastifyError.validation.map((v) => ({
            field: v.instancePath || v.params?.missingProperty || 'unknown',
            message: v.message ?? 'Invalid value',
          })),
        },
      });
    }
    fastify.log.error(error);
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
    });
  });

  // Auth hook
  await fastify.register(authPlugin, { apiKeys: config.apiKeys });

  // Routes
  await fastify.register(healthRoute, { prefix: '/health', db });
  await fastify.register(tasksRoute, { prefix: '/api/v1/tasks', db });

  return fastify;
}
