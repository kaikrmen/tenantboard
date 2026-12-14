import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

type TokenKind = 'tbs' | 'tbk';

export interface ParsedToken {
  kind: TokenKind;
  tenantId: string;
  hash: string;
}

const pattern =
  /^(tbs|tbk)\.([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.[\w-]{43}$/;

/**
 * Session tokens (tbs) and API keys (tbk) share one shape: kind.tenant.secret.
 * The tenant part only selects which rows may be searched. The secret proves the claim.
 */
export function issueToken(kind: TokenKind, tenantId: string): { token: string; hash: string } {
  const token = `${kind}.${tenantId}.${randomBytes(32).toString('base64url')}`;
  return { token, hash: hashToken(token) };
}

export function parseToken(token: string): ParsedToken | null {
  const match = pattern.exec(token);
  if (!match) return null;
  return { kind: match[1] as TokenKind, tenantId: match[2]!, hash: hashToken(token) };
}

/** A fast hash is enough here: the secret has 256 random bits, so it cannot be guessed offline. */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function csrfTokenFor(sessionToken: string): string {
  return createHmac('sha256', sessionToken).update('csrf').digest('base64url');
}

export function safeEqual(received: string, expected: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(received), digest(expected));
}
