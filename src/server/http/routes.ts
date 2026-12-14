import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  createCardInput,
  createKeyInput,
  deleteCardQuery,
  idParam,
  listAuditQuery,
  listCardsQuery,
  moveCardInput,
  roleInput,
  updateCardInput,
} from '../../shared/contract.js';
import type { Config } from '../config.js';
import { parse, unauthorized } from '../errors.js';
import type { Services } from '../services/index.js';
import type { Actor } from '../services/actor.js';
import {
  bearerToken,
  rejectCrossSiteWrites,
  requireCronSecret,
  requireCsrfToken,
} from './security.js';

declare module 'fastify' {
  interface FastifyRequest {
    actor: Actor | null;
  }
}

export function apiRoutes(services: Services, config: Config) {
  // The __Host- prefix makes the browser insist on Secure, Path=/ and no Domain.
  const cookieName = config.local ? 'session' : '__Host-session';
  const cookieOptions = {
    path: '/',
    httpOnly: true,
    secure: !config.local,
    sameSite: 'strict',
  } as const;

  const setSession = (reply: FastifyReply, token: string) =>
    reply.setCookie(cookieName, token, cookieOptions);

  /** Browsers attach cookies by themselves, so a session also needs the CSRF token. */
  async function authenticateSession(request: FastifyRequest): Promise<void> {
    const token = request.cookies[cookieName];
    if (!token) throw unauthorized();
    requireCsrfToken(request, token);
    request.actor = (await services.auth.fromSession(token)).actor;
  }

  async function authenticate(request: FastifyRequest): Promise<void> {
    const apiKey = bearerToken(request);
    if (!apiKey) return authenticateSession(request);
    request.actor = await services.auth.fromApiKey(apiKey);
  }

  return async function routes(api: FastifyInstance): Promise<void> {
    api.decorateRequest('actor', null);
    api.addHook('onRequest', rejectCrossSiteWrites);
    api.addHook('onSend', async (_request, reply) => {
      reply.header('cache-control', 'no-store');
    });

    api.get('/health', async () => {
      await services.db.withoutTenant((tx) => tx.query('select 1'));
      return { status: 'ok' };
    });

    api.get('/cron/purge-demos', async (request) => {
      requireCronSecret(request, config.cronSecret);
      return { purged: await services.demo.purgeExpired() };
    });

    api.post(
      '/demo/session',
      { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
      async (request, reply) => {
        const { role } = parse(roleInput, request.body);
        setSession(reply, await services.demo.start(role));
        return reply.code(204).send();
      },
    );

    api.get('/session', async (request, reply) => {
      const token = request.cookies[cookieName];
      return token ? (await services.auth.fromSession(token)).info : reply.code(204).send();
    });

    // These two accept a session only. An API key must not be able to trade itself for one.
    api.delete('/session', { onRequest: authenticateSession }, async (request, reply) => {
      await services.auth.closeSession(request.cookies[cookieName]!);
      return reply.clearCookie(cookieName, cookieOptions).code(204).send();
    });

    api.post('/demo/role', { onRequest: authenticateSession }, async (request, reply) => {
      const { role } = parse(roleInput, request.body);
      const token = await services.demo.switchRole(request.actor!, role);
      await services.auth.closeSession(request.cookies[cookieName]!);
      setSession(reply, token);
      return reply.code(204).send();
    });

    await api.register(async (secured) => {
      secured.addHook('onRequest', authenticate);

      secured.get('/boards', (request) => services.boards.listBoards(request.actor!));

      secured.get('/boards/:id', (request) =>
        services.boards.getBoard(request.actor!, parse(idParam, request.params).id),
      );

      secured.get('/boards/:id/cards', (request) =>
        services.boards.listCards(
          request.actor!,
          parse(idParam, request.params).id,
          parse(listCardsQuery, request.query),
        ),
      );

      secured.post('/boards/:id/cards', async (request, reply) => {
        const { id } = parse(idParam, request.params);
        const input = parse(createCardInput, request.body);
        return reply.code(201).send(await services.boards.createCard(request.actor!, id, input));
      });

      secured.patch('/cards/:id', (request) =>
        services.boards.updateCard(
          request.actor!,
          parse(idParam, request.params).id,
          parse(updateCardInput, request.body),
        ),
      );

      secured.post('/cards/:id/move', (request) =>
        services.boards.moveCard(
          request.actor!,
          parse(idParam, request.params).id,
          parse(moveCardInput, request.body),
        ),
      );

      secured.delete('/cards/:id', async (request, reply) => {
        const { id } = parse(idParam, request.params);
        const { version } = parse(deleteCardQuery, request.query);
        await services.boards.deleteCard(request.actor!, id, version);
        return reply.code(204).send();
      });

      secured.get('/audit', (request) =>
        services.audit.list(request.actor!, parse(listAuditQuery, request.query)),
      );

      secured.get('/api-keys', (request) => services.keys.list(request.actor!));

      secured.post('/api-keys', async (request, reply) => {
        const input = parse(createKeyInput, request.body);
        return reply.code(201).send(await services.keys.create(request.actor!, input));
      });

      secured.delete('/api-keys/:id', async (request, reply) => {
        await services.keys.revoke(request.actor!, parse(idParam, request.params).id);
        return reply.code(204).send();
      });
    });
  };
}
