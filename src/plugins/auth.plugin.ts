import { createHash, timingSafeEqual } from 'crypto';
import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { AuthenticationError, ForbiddenError } from '../errors/app.error.js';

declare module 'fastify' {
  interface RouteOptions {
    config?: {
      public?: boolean;
    };
  }
}

function hashKey(key: string): Buffer {
  return createHash('sha256').update(key).digest();
}

const authPlugin: FastifyPluginAsync<{ apiKeys: string[] }> = async (fastify, opts) => {
  const hashedKeys = opts.apiKeys.map(hashKey);

  fastify.addHook('onRequest', async (request: FastifyRequest, _reply) => {
    const routeConfig = (request.routeOptions as { config?: { public?: boolean } }).config;
    if (routeConfig?.public) return;

    const key = request.headers['x-api-key'];
    if (!key || typeof key !== 'string') {
      throw new AuthenticationError();
    }

    const incomingHash = hashKey(key);
    const isValid = hashedKeys.some((validHash) => {
      try {
        return timingSafeEqual(incomingHash, validHash);
      } catch {
        return false;
      }
    });

    if (!isValid) {
      throw new ForbiddenError();
    }
  });
};

export default fp(authPlugin, { name: 'auth' });
