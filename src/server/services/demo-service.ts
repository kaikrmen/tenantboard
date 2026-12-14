import { randomUUID } from 'node:crypto';
import type { Role } from '../../shared/contract.js';
import { roles } from '../../shared/contract.js';
import type { Database, Tx } from '../db/database.js';
import { AppError, forbidden } from '../errors.js';
import type { Actor } from './actor.js';
import { openSession } from './auth-service.js';
import { demoBoards, demoUsers, demoWorkspaceNames } from './demo-data.js';

const TENANT_LIFETIME_HOURS = 2;
const MAX_LIVE_TENANTS = 300;

/**
 * Every visitor gets a private workspace that expires, so nobody can spoil the demo for
 * anyone else. The count lives in the database: that limit holds across all instances.
 */
export class DemoService {
  constructor(private readonly db: Database) {}

  async start(role: Role): Promise<string> {
    await this.purgeExpired();
    const [live] = await this.db.withoutTenant((tx) =>
      tx.query<{ total: number }>('select count_live_demo_tenants() as total'),
    );
    if (live!.total >= MAX_LIVE_TENANTS) {
      throw new AppError(503, 'demo_full', 'All demo workspaces are in use. Try again later.');
    }

    const tenantId = randomUUID();
    const name = demoWorkspaceNames[live!.total % demoWorkspaceNames.length]!;
    return this.db.withTenant(tenantId, async (tx) => {
      await tx.query(
        `insert into tenants (id, name, expires_at)
         values ($1, $2, now() + make_interval(hours => $3))`,
        [tenantId, name, TENANT_LIFETIME_HOURS],
      );
      await insertBoards(tx, tenantId);
      const userIds = await insertUsers(tx, tenantId);
      return openSession(tx, tenantId, userIds[role]);
    });
  }

  /** Lets a visitor see the same workspace with other rights. Never allowed outside the demo. */
  async switchRole(actor: Actor, role: Role): Promise<string> {
    return this.db.withTenant(actor.tenantId, async (tx) => {
      const [user] = await tx.query<{ id: string }>(
        `select u.id from users u join tenants t on t.id = u.tenant_id
         where u.role = $1 and t.expires_at is not null`,
        [role],
      );
      if (!user) throw forbidden('Roles can only be switched in a demo workspace.');
      return openSession(tx, actor.tenantId, user.id);
    });
  }

  async purgeExpired(batchSize = 100): Promise<number> {
    const [result] = await this.db.withoutTenant((tx) =>
      tx.query<{ purged: number }>('select purge_expired_tenants($1) as purged', [batchSize]),
    );
    return result!.purged;
  }
}

async function insertUsers(tx: Tx, tenantId: string): Promise<Record<Role, string>> {
  const ids = { viewer: randomUUID(), editor: randomUUID(), admin: randomUUID() };
  await tx.query(
    `insert into users (tenant_id, id, name, role)
     select $1, * from unnest($2::uuid[], $3::text[], $4::text[])`,
    [tenantId, roles.map((role) => ids[role]), roles.map((role) => demoUsers[role]), roles],
  );
  return ids;
}

async function insertBoards(tx: Tx, tenantId: string): Promise<void> {
  for (const { name, cards } of demoBoards) {
    const boardId = randomUUID();
    await tx.query('insert into boards (tenant_id, id, name) values ($1, $2, $3)', [
      tenantId,
      boardId,
      name,
    ]);
    await tx.query(
      `insert into cards (tenant_id, board_id, status, title, description, position)
       select $1, $2, status, title, description, position - 1
       from unnest($3::text[], $4::text[], $5::text[])
         with ordinality as seed (status, title, description, position)`,
      [
        tenantId,
        boardId,
        cards.map(([status]) => status),
        cards.map(([, title]) => title),
        cards.map(([, , description]) => description),
      ],
    );
  }
}
