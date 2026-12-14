import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyServerOptions } from 'fastify';
import type { Config } from './config.js';
import type { Database } from './db/database.js';
import { AppError } from './errors.js';
import { mcpRoute } from './http/mcp.js';
import { apiRoutes } from './http/routes.js';
import { helmetOptions } from './http/security.js';
import { createServices } from './services/index.js';

interface AppOptions {
  config: Config;
  db: Database;
  /** Folder with the built UI. Left out on Vercel, where the CDN serves it. */
  webRoot?: string;
  logger?: FastifyServerOptions['logger'];
}

export async function buildApp({ config, db, webRoot, logger = false }: AppOptions) {
  const app = Fastify({ logger, trustProxy: config.trustProxy, bodyLimit: 32 * 1024 });
  // JSON only. A cross-site form can send text/plain without a preflight, so it is not accepted.
  app.removeContentTypeParser('text/plain');

  app.setErrorHandler((error, request, reply) => {
    const known = toAppError(error);
    if (known.status >= 500) request.log.error(error);
    return reply
      .code(known.status)
      .type('application/problem+json')
      .send({
        title: known.code.replaceAll('_', ' '),
        status: known.status,
        code: known.code,
        detail: known.message,
        ...known.extra,
      });
  });
  app.setNotFoundHandler(() => {
    throw new AppError(404, 'not_found', 'There is nothing at this address.');
  });

  await app.register(helmet, helmetOptions);
  await app.register(cookie);
  // Counts live in this process. It slows down one noisy client on one instance and is not
  // a global quota: see "Rate limiting" in the README.
  await app.register(rateLimit, { max: 200, timeWindow: '1 minute' });

  const services = createServices(db);
  await app.register(apiRoutes(services, config), { prefix: '/api' });
  await app.register(mcpRoute(services));
  if (webRoot) {
    // Loaded only here: on Vercel the CDN serves the files and the function never needs it.
    const { default: fastifyStatic } = await import('@fastify/static');
    await app.register(fastifyStatic, { root: webRoot });
  }

  return app;
}

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const status = (error as { statusCode?: number }).statusCode ?? 500;
  if (status === 429) {
    return new AppError(429, 'rate_limited', 'Too many requests. Wait a minute and try again.');
  }
  return status < 500
    ? new AppError(status, 'bad_request', (error as Error).message)
    : new AppError(500, 'internal', 'Something went wrong on our side.');
}
