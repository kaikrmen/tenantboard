import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AuditEntry, Board, Card, Page, Problem } from '../src/shared/contract.js';
import type { Database } from '../src/server/db/database.js';
import { cronSecret, startTestApp, Visitor } from './helpers.js';

let app: FastifyInstance;
let db: Database;
let ada: Visitor;
let emil: Visitor;
let vera: Visitor;

beforeAll(async () => {
  ({ app, db } = await startTestApp());
  ada = await Visitor.signIn(app, 'admin');
  emil = await Visitor.signIn(app, 'editor');
  vera = await Visitor.signIn(app, 'viewer');
});
afterAll(async () => {
  await app.close();
  await db.close();
});

const addCard = async (visitor: Visitor, boardId: string, title = 'New card') =>
  (await visitor.request('POST', `/api/boards/${boardId}/cards`, { title })).json<Card>();

describe('sessions', () => {
  it('sets a cookie that scripts cannot read and other sites cannot send', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/demo/session',
      payload: { role: 'viewer' },
    });
    expect(response.headers['set-cookie']).toMatch(
      /^__Host-session=[^;]+; Path=\/; HttpOnly; Secure; SameSite=Strict$/,
    );
  });

  it('answers 204 to a visitor without a session and 401 to a forged one', async () => {
    expect((await app.inject('/api/session')).statusCode).toBe(204);
    const forged = `tbs.${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}.${'A'.repeat(43)}`;
    for (const cookie of ['nonsense', forged]) {
      const response = await app.inject({
        url: '/api/session',
        headers: { cookie: `__Host-session=${cookie}` },
      });
      expect(response.statusCode).toBe(401);
    }
  });

  it('stops accepting a session after sign out', async () => {
    const visitor = await Visitor.signIn(app, 'viewer');
    expect((await visitor.request('DELETE', '/api/session')).statusCode).toBe(204);
    expect((await visitor.request('GET', '/api/boards')).statusCode).toBe(401);
  });

  it('changes role inside the same workspace and ends the old session', async () => {
    const visitor = await Visitor.signIn(app, 'viewer');
    const before = await visitor.firstBoard();
    const response = await visitor.request('POST', '/api/demo/role', { role: 'admin' });

    expect((await visitor.request('GET', '/api/boards')).statusCode).toBe(401);
    await visitor.useSession(response.headers['set-cookie'] as string);
    expect(visitor.info?.user.role).toBe('admin');
    expect((await visitor.firstBoard()).id).toBe(before.id);
  });
});

describe('request protection', () => {
  it('rejects a write without the CSRF token', async () => {
    const board = await emil.firstBoard();
    for (const token of ['', 'wrong']) {
      const response = await emil.request(
        'POST',
        `/api/boards/${board.id}/cards`,
        { title: 'Forged' },
        { 'x-csrf-token': token },
      );
      expect(response.statusCode).toBe(403);
      expect(response.json()).toMatchObject({ code: 'csrf' });
    }
  });

  it('rejects writes that a browser labels as cross-site', async () => {
    for (const site of ['cross-site', 'same-site']) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/demo/session',
        payload: { role: 'admin' },
        headers: { 'sec-fetch-site': site },
      });
      expect(response.statusCode).toBe(403);
    }
  });

  it('accepts JSON bodies only', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/demo/session',
      payload: '{"role":"admin"}',
      headers: { 'content-type': 'text/plain' },
    });
    expect(response.statusCode).toBe(415);
  });

  it('sends a strict content security policy', async () => {
    const policy = (await app.inject('/api/session')).headers['content-security-policy'];
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'self'");
    expect(policy).not.toContain('unsafe');
  });

  it('limits how fast one address can open demo workspaces', async () => {
    const attempts = await Promise.all(
      Array.from({ length: 12 }, () =>
        app.inject({
          method: 'POST',
          url: '/api/demo/session',
          payload: { role: 'nobody' },
          remoteAddress: '203.0.113.9',
        }),
      ),
    );
    expect(attempts.map((response) => response.statusCode)).toContain(429);
  });

  it('runs the purge job only with the cron secret', async () => {
    const call = (authorization?: string) =>
      app.inject({ url: '/api/cron/purge-demos', headers: authorization ? { authorization } : {} });
    expect((await call()).statusCode).toBe(401);
    expect((await call('Bearer wrong')).statusCode).toBe(401);
    expect((await call(`Bearer ${cronSecret}`)).statusCode).toBe(200);
  });
});

describe('roles', () => {
  it('lets a viewer read and nothing else', async () => {
    const board = await vera.firstBoard();
    const card = board.cards[0]!;
    const attempts = await Promise.all([
      vera.request('POST', `/api/boards/${board.id}/cards`, { title: 'No' }),
      vera.request('PATCH', `/api/cards/${card.id}`, { title: 'No', version: 1 }),
      vera.request('POST', `/api/cards/${card.id}/move`, { status: 'done', index: 0, version: 1 }),
      vera.request('DELETE', `/api/cards/${card.id}?version=1`),
      vera.request('GET', '/api/audit'),
      vera.request('GET', '/api/api-keys'),
    ]);
    expect(attempts.map((response) => response.statusCode)).toEqual([403, 403, 403, 403, 403, 403]);
    expect(await vera.firstBoard()).toEqual(board);
  });

  it('keeps deletion, audit and keys for admins', async () => {
    const board = await emil.firstBoard();
    const card = await addCard(emil, board.id);
    const remove = `/api/cards/${card.id}?version=${card.version}`;
    expect((await emil.request('DELETE', remove)).statusCode).toBe(403);
    expect((await emil.request('GET', '/api/audit')).statusCode).toBe(403);
    expect(
      (await emil.request('POST', '/api/api-keys', { name: 'k', scopes: ['board:read'] }))
        .statusCode,
    ).toBe(403);
  });
});

describe('cards', () => {
  it('answers 404 for a board or card of another workspace', async () => {
    const theirs = await emil.firstBoard();
    const cardUrl = `/api/cards/${theirs.cards[0]!.id}`;
    const attempts = await Promise.all([
      ada.request('GET', `/api/boards/${theirs.id}`),
      ada.request('POST', `/api/boards/${theirs.id}/cards`, { title: 'Planted' }),
      ada.request('PATCH', cardUrl, { title: 'Taken', version: 1 }),
      ada.request('POST', `${cardUrl}/move`, { status: 'done', index: 0, version: 1 }),
      ada.request('DELETE', `${cardUrl}?version=1`),
    ]);
    expect(attempts.map((response) => response.statusCode)).toEqual([404, 404, 404, 404, 404]);
    expect(await emil.firstBoard()).toEqual(theirs);
  });

  it('rejects input that does not match the schema', async () => {
    const { id } = await emil.firstBoard();
    const url = `/api/boards/${id}/cards`;
    const attempts = await Promise.all([
      emil.request('POST', url, { title: '   ' }),
      emil.request('POST', url, { title: 'x'.repeat(121) }),
      emil.request('POST', url, { title: 'ok', status: 'archived' }),
      emil.request('POST', url, { title: 'ok', tenantId: 'someone-else' }),
      emil.request('GET', '/api/boards/not-a-uuid'),
      emil.request('GET', `${url}?limit=51`),
      emil.request('GET', `${url}?cursor=garbage`),
    ]);
    expect(attempts.map((response) => response.statusCode)).toEqual(Array(7).fill(400));
    expect(attempts[0].json()).toMatchObject({
      code: 'invalid_input',
      issues: [{ path: 'title' }],
    });
  });

  it('applies one of two edits made from the same version and returns the winner', async () => {
    const board = await emil.firstBoard();
    const card = await addCard(emil, board.id);
    const edit = (title: string) =>
      emil.request('PATCH', `/api/cards/${card.id}`, { title, version: card.version });

    const responses = await Promise.all([edit('First'), edit('Second')]);
    const won = responses.find((response) => response.statusCode === 200)!.json<Card>();
    const lost = responses.find((response) => response.statusCode === 409)!.json<Problem>();

    expect(won.version).toBe(2);
    expect(lost).toMatchObject({ code: 'version_conflict', current: won });
  });

  it('moves a card to an exact place and keeps the order without gaps', async () => {
    const { id, cards } = await emil.firstBoard();
    const moving = cards.find((card) => card.status === 'done')!;
    const response = await emil.request('POST', `/api/cards/${moving.id}/move`, {
      status: 'backlog',
      index: 1,
      version: moving.version,
    });
    expect(response.json()).toMatchObject({ status: 'backlog', position: 1, version: 2 });

    const after = (await emil.request('GET', `/api/boards/${id}`)).json<Board>();
    const backlog = after.cards.filter((card) => card.status === 'backlog');
    expect(backlog[1]!.id).toBe(moving.id);
    expect(backlog.map((card) => card.position)).toEqual(backlog.map((_, index) => index));

    const stale = await emil.request('POST', `/api/cards/${moving.id}/move`, {
      status: 'done',
      index: 0,
      version: moving.version,
    });
    expect(stale.statusCode).toBe(409);
  });

  it('pages through every card once, also when one is added on the way', async () => {
    const board = await ada.firstBoard();
    const seen: string[] = [];
    let cursor = '';
    do {
      const url = `/api/boards/${board.id}/cards?limit=3${cursor && `&cursor=${cursor}`}`;
      const page = (await ada.request('GET', url)).json<Page<Card>>();
      seen.push(...page.items.map((card) => card.id));
      if (!cursor) await addCard(ada, board.id, 'Added while paging');
      cursor = page.nextCursor ?? '';
    } while (cursor);

    const all = (await ada.firstBoard()).cards.map((card) => card.id);
    expect(seen).toHaveLength(all.length);
    expect(new Set(seen)).toEqual(new Set(all));
  });

  it('stops at the card limit even when requests arrive together', async () => {
    const visitor = await Visitor.signIn(app, 'editor');
    const board = await visitor.firstBoard();
    for (let count = board.cards.length; count < 98; count++) await addCard(visitor, board.id);

    const responses = await Promise.all(
      Array.from({ length: 4 }, () =>
        visitor.request('POST', `/api/boards/${board.id}/cards`, { title: 'Last one' }),
      ),
    );
    expect(responses.map((response) => response.statusCode).sort()).toEqual([201, 201, 409, 409]);
  });
});

describe('audit log', () => {
  it('records who did what, newest first, and nothing for failed writes', async () => {
    const visitor = await Visitor.signIn(app, 'admin');
    const board = await visitor.firstBoard();
    const card = await addCard(visitor, board.id, 'Audited');
    await visitor.request('PATCH', `/api/cards/${card.id}`, { title: 'Lost', version: 99 });
    await visitor.request('DELETE', `/api/cards/${card.id}?version=1`);

    const first = (await visitor.request('GET', '/api/audit?limit=1')).json<Page<AuditEntry>>();
    expect(first.items).toMatchObject([
      { actor: 'Ada Moreno', action: 'card.deleted', subjectId: card.id },
    ]);
    const second = (
      await visitor.request('GET', `/api/audit?limit=1&cursor=${first.nextCursor}`)
    ).json<Page<AuditEntry>>();
    expect(second).toMatchObject({ items: [{ action: 'card.created' }], nextCursor: null });
  });
});
