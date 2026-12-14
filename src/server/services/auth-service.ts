import type { KeyScope, Role, SessionInfo } from '../../shared/contract.js';
import type { Database, Tx } from '../db/database.js';
import { unauthorized } from '../errors.js';
import { csrfTokenFor, issueToken, parseToken } from '../tokens.js';
import { permissionsByRole, type Actor } from './actor.js';

const SESSION_HOURS = 8;

export interface SignedIn {
  actor: Actor;
  info: SessionInfo;
}

export async function openSession(tx: Tx, tenantId: string, userId: string): Promise<string> {
  const { token, hash } = issueToken('tbs', tenantId);
  await tx.query(
    `insert into sessions (tenant_id, token_hash, user_id, expires_at)
     values ($1, $2, $3, now() + make_interval(hours => $4))`,
    [tenantId, hash, userId, SESSION_HOURS],
  );
  return token;
}

export class AuthService {
  constructor(private readonly db: Database) {}

  async fromSession(token: string): Promise<SignedIn> {
    const parsed = parseToken(token);
    if (parsed?.kind !== 'tbs') throw unauthorized();

    const [row] = await this.db.withTenant(parsed.tenantId, (tx) =>
      tx.query<{ userName: string; role: Role; tenantName: string; expiresAt: string | null }>(
        `select u.name as "userName", u.role, t.name as "tenantName", t.expires_at as "expiresAt"
         from sessions s
         join users u on u.tenant_id = s.tenant_id and u.id = s.user_id
         join tenants t on t.id = s.tenant_id
         where s.token_hash = $1 and s.expires_at > now()
           and (t.expires_at is null or t.expires_at > now())`,
        [parsed.hash],
      ),
    );
    if (!row) throw unauthorized();

    const permissions = permissionsByRole[row.role];
    return {
      actor: {
        tenantId: parsed.tenantId,
        name: row.userName,
        permissions: new Set(permissions),
      },
      info: {
        user: { name: row.userName, role: row.role },
        tenant: { name: row.tenantName, expiresAt: row.expiresAt },
        permissions,
        csrfToken: csrfTokenFor(token),
      },
    };
  }

  async fromApiKey(token: string): Promise<Actor> {
    const parsed = parseToken(token);
    if (parsed?.kind !== 'tbk') throw unauthorized();

    const [key] = await this.db.withTenant(parsed.tenantId, (tx) =>
      tx.query<{ name: string; scopes: KeyScope[] }>(
        `select k.name, k.scopes
         from api_keys k join tenants t on t.id = k.tenant_id
         where k.token_hash = $1 and k.revoked_at is null
           and (t.expires_at is null or t.expires_at > now())`,
        [parsed.hash],
      ),
    );
    if (!key) throw unauthorized();
    return {
      tenantId: parsed.tenantId,
      name: `API key: ${key.name}`,
      permissions: new Set(key.scopes),
    };
  }

  async closeSession(token: string): Promise<void> {
    const parsed = parseToken(token);
    if (parsed?.kind !== 'tbs') return;
    await this.db.withTenant(parsed.tenantId, (tx) =>
      tx.query('delete from sessions where token_hash = $1', [parsed.hash]),
    );
  }
}
