import type { Permission, Role } from '../../shared/contract.js';
import { forbidden } from '../errors.js';

/**
 * Whoever makes a request: a signed-in person or an API key used by an assistant.
 * Services only look at this, never at cookies, headers or the protocol in use.
 */
export interface Actor {
  tenantId: string;
  name: string;
  permissions: ReadonlySet<Permission>;
}

const viewer: Permission[] = ['board:read'];
const editor: Permission[] = [...viewer, 'card:write'];
const admin: Permission[] = [...editor, 'card:delete', 'audit:read', 'key:manage'];

export const permissionsByRole: Record<Role, Permission[]> = { viewer, editor, admin };

export function requirePermission(actor: Actor, permission: Permission): void {
  if (!actor.permissions.has(permission)) {
    throw forbidden(`This action needs the ${permission} permission.`);
  }
}
