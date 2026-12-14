import type { ApiKey, CreateKeyInput } from '../../shared/contract.js';
import type { Database } from '../db/database.js';
import { limitReached, notFound } from '../errors.js';
import { issueToken } from '../tokens.js';
import { requirePermission, type Actor } from './actor.js';
import { recordAudit } from './audit-service.js';

const MAX_ACTIVE_KEYS = 5;
const columns = 'id, name, scopes, created_at as "createdAt"';

export class KeyService {
  constructor(private readonly db: Database) {}

  async list(actor: Actor): Promise<ApiKey[]> {
    requirePermission(actor, 'key:manage');
    return this.db.withTenant(actor.tenantId, (tx) =>
      tx.query<ApiKey>(
        `select ${columns} from api_keys where revoked_at is null order by created_at desc`,
      ),
    );
  }

  /** The token is returned once. Only its hash is stored, so it cannot be shown again. */
  async create(actor: Actor, input: CreateKeyInput): Promise<ApiKey & { token: string }> {
    requirePermission(actor, 'key:manage');
    const { token, hash } = issueToken('tbk', actor.tenantId);
    return this.db.withTenant(actor.tenantId, async (tx) => {
      await tx.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [actor.tenantId]);
      const active = await tx.query('select id from api_keys where revoked_at is null');
      if (active.length >= MAX_ACTIVE_KEYS) {
        throw limitReached(
          `A workspace can have ${MAX_ACTIVE_KEYS} active keys. Revoke one first.`,
        );
      }
      const [key] = await tx.query<ApiKey>(
        `insert into api_keys (tenant_id, name, token_hash, scopes)
         values ($1, $2, $3, $4) returning ${columns}`,
        [actor.tenantId, input.name, hash, input.scopes],
      );
      await recordAudit(tx, actor, 'key.created', key!.id, {
        name: input.name,
        scopes: input.scopes,
      });
      return { ...key!, token };
    });
  }

  async revoke(actor: Actor, keyId: string): Promise<void> {
    requirePermission(actor, 'key:manage');
    await this.db.withTenant(actor.tenantId, async (tx) => {
      const [revoked] = await tx.query<{ name: string }>(
        `update api_keys set revoked_at = now()
         where id = $1 and revoked_at is null returning name`,
        [keyId],
      );
      if (!revoked) throw notFound('The API key');
      await recordAudit(tx, actor, 'key.revoked', keyId, { name: revoked.name });
    });
  }
}
