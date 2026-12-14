import { z } from 'zod';

export const roles = ['viewer', 'editor', 'admin'] as const;
export const statuses = ['backlog', 'doing', 'review', 'done'] as const;
export const keyScopes = ['board:read', 'card:write'] as const;

export type Role = (typeof roles)[number];
export type Status = (typeof statuses)[number];
export type KeyScope = (typeof keyScopes)[number];
export type Permission = KeyScope | 'card:delete' | 'audit:read' | 'key:manage';

const title = z.string().trim().min(1).max(120);
const description = z.string().trim().max(2000);
const version = z.number().int().positive();
const pageSize = z.coerce.number().int().min(1).max(50).default(20);
const cursor = z.string().max(200).optional();

export const idParam = z.strictObject({ id: z.uuid() });
export const roleInput = z.strictObject({ role: z.enum(roles) });
export const createCardInput = z.strictObject({
  title,
  description: description.default(''),
  status: z.enum(statuses).default('backlog'),
});
export const updateCardInput = z
  .strictObject({ title: title.optional(), description: description.optional(), version })
  .refine((input) => input.title !== undefined || input.description !== undefined, {
    message: 'Send a title or a description',
  });
export const moveCardInput = z.strictObject({
  status: z.enum(statuses),
  index: z.number().int().min(0).max(1000),
  version,
});
export const deleteCardQuery = z.strictObject({ version: z.coerce.number().int().positive() });
export const listCardsQuery = z.strictObject({
  status: z.enum(statuses).optional(),
  limit: pageSize,
  cursor,
});
export const listAuditQuery = z.strictObject({ limit: pageSize, cursor });
export const createKeyInput = z.strictObject({
  name: z.string().trim().min(1).max(60),
  scopes: z
    .array(z.enum(keyScopes))
    .min(1)
    .transform((scopes) => [...new Set(scopes)]),
});

export type CreateCardInput = z.infer<typeof createCardInput>;
export type UpdateCardInput = z.infer<typeof updateCardInput>;
export type MoveCardInput = z.infer<typeof moveCardInput>;
export type ListCardsQuery = z.infer<typeof listCardsQuery>;
export type ListAuditQuery = z.infer<typeof listAuditQuery>;
export type CreateKeyInput = z.infer<typeof createKeyInput>;

export interface Card {
  id: string;
  boardId: string;
  title: string;
  description: string;
  status: Status;
  position: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardSummary {
  id: string;
  name: string;
}

export interface Board extends BoardSummary {
  cards: Card[];
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  subjectId: string;
  detail: { title?: string; name?: string; from?: Status; to?: Status; [more: string]: unknown };
  createdAt: string;
}

export interface ApiKey {
  id: string;
  name: string;
  scopes: KeyScope[];
  createdAt: string;
}

export interface Page<Item> {
  items: Item[];
  nextCursor: string | null;
}

export interface SessionInfo {
  user: { name: string; role: Role };
  tenant: { name: string; expiresAt: string | null };
  permissions: Permission[];
  csrfToken: string;
}

export interface Problem {
  title: string;
  status: number;
  code: string;
  detail: string;
}
