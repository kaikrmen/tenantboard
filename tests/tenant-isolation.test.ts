import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '../src/server/db/database.js';
import { openDatabase } from './helpers.js';

const tables = ['tenants', 'users', 'sessions', 'api_keys', 'boards', 'cards', 'audit_log'];

interface Seeded {
  tenantId: string;
  boardId: string;
  cardId: string;
}

async function seedTenant(db: Database, name: string): Promise<Seeded> {
  const ids = { tenantId: randomUUID(), boardId: randomUUID(), cardId: randomUUID() };
  const userId = randomUUID();
  await db.withTenant(ids.tenantId, async (tx) => {
    await tx.query(
      `insert into tenants (id, name, expires_at) values ($1, $2, now() + interval '1 hour')`,
      [ids.tenantId, name],
    );
    await tx.query(
      `insert into users (tenant_id, id, name, role) values ($1, $2, 'Ann', 'admin')`,
      [ids.tenantId, userId],
    );
    await tx.query(
      `insert into sessions (tenant_id, token_hash, user_id, expires_at)
       values ($1, 'session-hash', $2, now() + interval '1 hour')`,
      [ids.tenantId, userId],
    );
    await tx.query(
      `insert into api_keys (tenant_id, name, token_hash, scopes)
       values ($1, 'key', 'key-hash', '{board:read}')`,
      [ids.tenantId],
    );
    await tx.query(`insert into boards (tenant_id, id, name) values ($1, $2, 'Board')`, [
      ids.tenantId,
      ids.boardId,
    ]);
    await tx.query(
      `insert into cards (tenant_id, id, board_id, title, status, position)
       values ($1, $2, $3, 'Secret plan', 'backlog', 0)`,
      [ids.tenantId, ids.cardId, ids.boardId],
    );
    await tx.query(
      `insert into audit_log (tenant_id, actor, action, subject_id) values ($1, 'Ann', 'x', $2)`,
      [ids.tenantId, ids.cardId],
    );
  });
  return ids;
}

describe('row-level security', () => {
  let db: Database;
  let mine: Seeded;
  let theirs: Seeded;

  beforeAll(async () => {
    db = await openDatabase();
    mine = await seedTenant(db, 'Mine');
    theirs = await seedTenant(db, 'Theirs');
  });
  afterAll(() => db.close());

  it.each(tables)('shows only the current tenant in %s', async (table) => {
    const key = table === 'tenants' ? 'id' : 'tenant_id';
    const rows = await db.withTenant(mine.tenantId, (tx) =>
      tx.query<{ owner: string }>(`select ${key} as owner from ${table}`),
    );
    expect(rows).toEqual([{ owner: mine.tenantId }]);
  });

  it.each(tables)('shows nothing in %s when no tenant is set', async (table) => {
    const rows = await db.withoutTenant((tx) => tx.query(`select * from ${table}`));
    expect(rows).toEqual([]);
  });

  it('does not find another tenant row by its exact id', async () => {
    const rows = await db.withTenant(mine.tenantId, (tx) =>
      tx.query('select * from cards where id = $1', [theirs.cardId]),
    );
    expect(rows).toEqual([]);
  });

  it('does not update or delete another tenant row', async () => {
    const changed = await db.withTenant(mine.tenantId, async (tx) => [
      ...(await tx.query(`update cards set title = 'Taken' where id = $1 returning id`, [
        theirs.cardId,
      ])),
      ...(await tx.query('delete from cards where id = $1 returning id', [theirs.cardId])),
    ]);
    expect(changed).toEqual([]);

    const [card] = await db.withTenant(theirs.tenantId, (tx) =>
      tx.query('select title from cards where id = $1', [theirs.cardId]),
    );
    expect(card).toEqual({ title: 'Secret plan' });
  });

  it('rejects inserting a row for another tenant', async () => {
    const insert = db.withTenant(mine.tenantId, (tx) =>
      tx.query(`insert into boards (tenant_id, name) values ($1, 'Planted')`, [theirs.tenantId]),
    );
    await expect(insert).rejects.toThrow(/row-level security/);
  });

  it('rejects a card that points at a board of another tenant', async () => {
    const insert = db.withTenant(mine.tenantId, (tx) =>
      tx.query(
        `insert into cards (tenant_id, board_id, title, status, position)
         values ($1, $2, 'Planted', 'backlog', 0)`,
        [mine.tenantId, theirs.boardId],
      ),
    );
    await expect(insert).rejects.toThrow(/foreign key/);
  });

  it('rejects moving a row to another tenant', async () => {
    const move = db.withTenant(mine.tenantId, (tx) =>
      tx.query('update cards set tenant_id = $1', [theirs.tenantId]),
    );
    await expect(move).rejects.toThrow(/permission denied/);
  });

  it('does not let the application rewrite the audit log or switch policies off', async () => {
    for (const sql of [
      `update audit_log set actor = 'Nobody'`,
      'delete from audit_log',
      'alter table cards disable row level security',
      'drop policy tenant_isolation on cards',
    ]) {
      await expect(db.withTenant(mine.tenantId, (tx) => tx.query(sql))).rejects.toThrow(
        /permission denied|must be owner/,
      );
    }
  });

  it('forgets the tenant when a transaction ends, whether it commits or fails', async () => {
    await db.withTenant(mine.tenantId, (tx) => tx.query('select 1'));
    expect(await db.withoutTenant((tx) => tx.query('select id from cards'))).toEqual([]);

    const failing = db.withTenant(mine.tenantId, (tx) => tx.query('select 1 / 0'));
    await expect(failing).rejects.toThrow(/division by zero/);
    expect(await db.withoutTenant((tx) => tx.query('select id from cards'))).toEqual([]);
  });

  it('purges expired workspaces only', async () => {
    const expired = randomUUID();
    await db.withTenant(expired, (tx) =>
      tx.query(
        `insert into tenants (id, name, expires_at) values ($1, 'Old', now() - interval '1 minute')`,
        [expired],
      ),
    );
    const [result] = await db.withoutTenant((tx) =>
      tx.query<{ purged: number }>('select purge_expired_tenants(100) as purged'),
    );
    expect(result!.purged).toBeGreaterThanOrEqual(1);

    const remaining = (id: string) =>
      db.withTenant(id, (tx) => tx.query('select name from tenants'));
    expect(await remaining(expired)).toEqual([]);
    expect(await remaining(mine.tenantId)).toEqual([{ name: 'Mine' }]);
  });
});
