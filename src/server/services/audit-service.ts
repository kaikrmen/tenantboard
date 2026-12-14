import { z } from 'zod';
import type { AuditEntry, ListAuditQuery, Page } from '../../shared/contract.js';
import type { Database, Tx } from '../db/database.js';
import { requirePermission, type Actor } from './actor.js';
import { decodeCursor, encodeCursor } from './cursor.js';

const cursorKey = z.tuple([z.string().regex(/^\d{1,18}$/)]);

type Action =
  'card.created' | 'card.updated' | 'card.moved' | 'card.deleted' | 'key.created' | 'key.revoked';

/** Called inside the transaction that makes the change, so neither exists without the other. */
export async function recordAudit(
  tx: Tx,
  actor: Actor,
  action: Action,
  subjectId: string,
  detail: Record<string, unknown>,
): Promise<void> {
  await tx.query(
    `insert into audit_log (tenant_id, actor, action, subject_id, detail)
     values ($1, $2, $3, $4, $5)`,
    [actor.tenantId, actor.name, action, subjectId, JSON.stringify(detail)],
  );
}

export class AuditService {
  constructor(private readonly db: Database) {}

  async list(actor: Actor, { limit, cursor }: ListAuditQuery): Promise<Page<AuditEntry>> {
    requirePermission(actor, 'audit:read');
    const before = cursor ? decodeCursor(cursor, cursorKey)[0] : null;
    const rows = await this.db.withTenant(actor.tenantId, (tx) =>
      tx.query<AuditEntry>(
        `select id::text, actor, action, subject_id as "subjectId", detail,
                created_at as "createdAt"
         from audit_log
         where $1::bigint is null or id < $1::bigint
         order by audit_log.id desc
         limit $2`,
        [before, limit + 1],
      ),
    );
    const items = rows.slice(0, limit);
    return {
      items,
      nextCursor: rows.length > limit ? encodeCursor([items.at(-1)!.id]) : null,
    };
  }
}
