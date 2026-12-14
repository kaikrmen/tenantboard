import type { AddressInfo } from 'node:net';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AuditEntry, BoardSummary, Card, Page } from '../src/shared/contract.js';
import type { Database } from '../src/server/db/database.js';
import { startTestApp, Visitor } from './helpers.js';

let app: FastifyInstance;
let db: Database;
let endpoint: URL;
let owner: Visitor;
let readOnly: Client;
let writer: Client;

async function connect(token: string): Promise<Client> {
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(endpoint, {
      requestInit: { headers: { authorization: `Bearer ${token}` } },
    }),
  );
  return client;
}

async function call<Result>(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const [content] = result.content as { text: string }[];
  return {
    failed: result.isError === true,
    text: content!.text,
    data: parseJson<Result>(content!.text),
  };
}

function parseJson<Result>(text: string): Result {
  try {
    return JSON.parse(text) as Result;
  } catch {
    return undefined as Result;
  }
}

beforeAll(async () => {
  ({ app, db } = await startTestApp());
  await app.listen({ host: '127.0.0.1', port: 0 });
  endpoint = new URL(`http://127.0.0.1:${(app.server.address() as AddressInfo).port}/mcp`);
  owner = await Visitor.signIn(app, 'admin');
  readOnly = await connect(await owner.createKey(['board:read']));
  writer = await connect(await owner.createKey(['board:read', 'card:write']));
});
afterAll(async () => {
  await readOnly.close();
  await writer.close();
  await app.close();
  await db.close();
});

describe('MCP server', () => {
  it('offers the board tools', async () => {
    const { tools } = await readOnly.listTools();
    expect(tools.map((tool) => tool.name)).toEqual([
      'list_boards',
      'list_cards',
      'create_card',
      'update_card',
      'move_card',
    ]);
  });

  it('works on the same data as the REST API and leaves the same audit trail', async () => {
    const { data: boards } = await call<BoardSummary[]>(writer, 'list_boards');
    const boardId = boards[0]!.id;
    const { data: card } = await call<Card>(writer, 'create_card', { boardId, title: 'By MCP' });
    const { data: moved } = await call<Card>(writer, 'move_card', {
      cardId: card.id,
      status: 'review',
      index: 0,
      version: card.version,
    });

    const board = await owner.firstBoard();
    expect(board.cards.find(({ id }) => id === card.id)).toEqual(moved);
    const audit = (await owner.request('GET', '/api/audit?limit=2')).json<Page<AuditEntry>>();
    expect(audit.items.map(({ actor, action }) => [actor, action])).toEqual([
      ['API key: Test key', 'card.moved'],
      ['API key: Test key', 'card.created'],
    ]);
  });

  it('enforces scopes, versions, schemas and the tenant boundary', async () => {
    const board = await owner.firstBoard();
    const card = board.cards[0]!;

    const noScope = await call(readOnly, 'create_card', { boardId: board.id, title: 'No' });
    expect(noScope).toMatchObject({ failed: true, data: { code: 'forbidden' } });

    const stale = await call(writer, 'update_card', { cardId: card.id, title: 'Old', version: 99 });
    expect(stale).toMatchObject({ failed: true, data: { code: 'version_conflict' } });

    const invalid = await call(writer, 'create_card', { boardId: board.id, title: '' });
    expect(invalid.failed).toBe(true);

    const other = await (await Visitor.signIn(app, 'admin')).firstBoard();
    const foreign = await call(writer, 'list_cards', { boardId: other.id });
    expect(foreign).toMatchObject({ failed: true, data: { code: 'not_found' } });
  });
});

describe('API keys', () => {
  const post = (headers: Record<string, string>) =>
    app.inject({
      method: 'POST',
      url: '/mcp',
      payload: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      headers: { accept: 'application/json, text/event-stream', ...headers },
    });

  it('are required by the MCP endpoint, and a browser session does not replace them', async () => {
    expect((await post({})).statusCode).toBe(401);
    expect((await post({ authorization: 'Bearer nope' })).statusCode).toBe(401);
    expect((await owner.request('POST', '/mcp', { jsonrpc: '2.0' })).statusCode).toBe(401);
  });

  it('are stored as a hash, shown once, and stop working when revoked', async () => {
    const admin = await Visitor.signIn(app, 'admin');
    const token = await admin.createKey(['board:read']);
    const authorization = `Bearer ${token}`;
    expect((await app.inject({ url: '/api/boards', headers: { authorization } })).statusCode).toBe(
      200,
    );

    const listed = await admin.request('GET', '/api/api-keys');
    expect(listed.body).not.toContain(token);
    const tenantId = token.split('.')[1]!;
    const stored = await db.withTenant(tenantId, (tx) => tx.query('select * from api_keys'));
    expect(JSON.stringify(stored)).not.toContain(token.split('.')[2]);

    const [{ id }] = listed.json<[{ id: string }]>();
    expect((await admin.request('DELETE', `/api/api-keys/${id}`)).statusCode).toBe(204);
    expect((await app.inject({ url: '/api/boards', headers: { authorization } })).statusCode).toBe(
      401,
    );
  });

  it('cannot be traded for a session with more rights', async () => {
    const admin = await Visitor.signIn(app, 'admin');
    const response = await app.inject({
      method: 'POST',
      url: '/api/demo/role',
      payload: { role: 'admin' },
      headers: { authorization: `Bearer ${await admin.createKey(['board:read'])}` },
    });
    expect(response.statusCode).toBe(401);
  });

  it('do not reach another workspace when the tenant part is swapped', async () => {
    const token = await owner.createKey(['board:read']);
    const otherKey = await (await Visitor.signIn(app, 'admin')).createKey(['board:read']);
    const [kind, , secret] = token.split('.');
    const forged = [kind, otherKey.split('.')[1], secret].join('.');
    expect((await post({ authorization: `Bearer ${forged}` })).statusCode).toBe(401);
  });
});
