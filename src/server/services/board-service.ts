import { z } from 'zod';
import type {
  Board,
  BoardSummary,
  Card,
  CreateCardInput,
  ListCardsQuery,
  MoveCardInput,
  Page,
  UpdateCardInput,
} from '../../shared/contract.js';
import type { Database, Tx } from '../db/database.js';
import { AppError, limitReached, notFound } from '../errors.js';
import { requirePermission, type Actor } from './actor.js';
import { recordAudit } from './audit-service.js';
import { decodeCursor, encodeCursor } from './cursor.js';

const MAX_CARDS_PER_BOARD = 100;
const columns = `id, board_id as "boardId", title, description, status, position, version,
  created_at as "createdAt", updated_at as "updatedAt"`;
const createdMicros = '(extract(epoch from created_at) * 1000000)::bigint';
const cursorKey = z.tuple([z.string().regex(/^\d{1,18}$/), z.uuid()]);

export class BoardService {
  constructor(private readonly db: Database) {}

  async listBoards(actor: Actor): Promise<BoardSummary[]> {
    requirePermission(actor, 'board:read');
    return this.db.withTenant(actor.tenantId, (tx) =>
      tx.query<BoardSummary>('select id, name from boards order by created_at, name'),
    );
  }

  async getBoard(actor: Actor, boardId: string): Promise<Board> {
    requirePermission(actor, 'board:read');
    return this.db.withTenant(actor.tenantId, async (tx) => {
      const board = await findBoard(tx, boardId);
      const cards = await tx.query<Card>(
        `select ${columns} from cards where board_id = $1 order by position, id`,
        [boardId],
      );
      return { ...board, cards };
    });
  }

  async listCards(
    actor: Actor,
    boardId: string,
    { status, limit, cursor }: ListCardsQuery,
  ): Promise<Page<Card>> {
    requirePermission(actor, 'board:read');
    const [afterMicros, afterId] = cursor ? decodeCursor(cursor, cursorKey) : [null, null];
    return this.db.withTenant(actor.tenantId, async (tx) => {
      await findBoard(tx, boardId);
      const rows = await tx.query<Card & { micros: string }>(
        `select ${columns}, ${createdMicros}::text as micros
         from cards
         where board_id = $1
           and ($2::text is null or status = $2)
           and ($3::bigint is null or (${createdMicros}, id) > ($3::bigint, $4::uuid))
         order by created_at, id
         limit $5`,
        [boardId, status ?? null, afterMicros, afterId, limit + 1],
      );
      const page = rows.slice(0, limit);
      const last = page.at(-1);
      return {
        items: page.map(({ micros: _, ...card }) => card),
        nextCursor: rows.length > limit && last ? encodeCursor([last.micros, last.id]) : null,
      };
    });
  }

  async createCard(actor: Actor, boardId: string, input: CreateCardInput): Promise<Card> {
    requirePermission(actor, 'card:write');
    return this.db.withTenant(actor.tenantId, async (tx) => {
      await findBoard(tx, boardId);
      await lockBoard(tx, boardId);
      const [usage] = await tx.query<{ total: number; nextPosition: number }>(
        `select count(*)::integer as total, coalesce(max(position) + 1, 0) as "nextPosition"
         from cards where board_id = $1`,
        [boardId],
      );
      if (usage!.total >= MAX_CARDS_PER_BOARD) {
        throw limitReached(`A board can hold ${MAX_CARDS_PER_BOARD} cards. Delete one first.`);
      }
      const [card] = await tx.query<Card>(
        `insert into cards (tenant_id, board_id, title, description, status, position)
         values ($1, $2, $3, $4, $5, $6) returning ${columns}`,
        [
          actor.tenantId,
          boardId,
          input.title,
          input.description,
          input.status,
          usage!.nextPosition,
        ],
      );
      await recordAudit(tx, actor, 'card.created', card!.id, {
        title: card!.title,
        status: card!.status,
      });
      return card!;
    });
  }

  async updateCard(actor: Actor, cardId: string, input: UpdateCardInput): Promise<Card> {
    requirePermission(actor, 'card:write');
    return this.db.withTenant(actor.tenantId, async (tx) => {
      const [card] = await tx.query<Card>(
        `update cards
         set title = coalesce($3, title), description = coalesce($4, description),
             version = version + 1, updated_at = now()
         where id = $1 and version = $2 returning ${columns}`,
        [cardId, input.version, input.title ?? null, input.description ?? null],
      );
      if (!card) throw await explainMiss(tx, cardId);
      await recordAudit(tx, actor, 'card.updated', cardId, {
        title: card.title,
        changed: (['title', 'description'] as const).filter((field) => input[field] !== undefined),
      });
      return card;
    });
  }

  async moveCard(actor: Actor, cardId: string, input: MoveCardInput): Promise<Card> {
    requirePermission(actor, 'card:write');
    return this.db.withTenant(actor.tenantId, async (tx) => {
      const before = await findCard(tx, cardId);
      if (before.version !== input.version) throw versionConflict(before);
      await lockBoard(tx, before.boardId);

      const [moved] = await tx.query<Card>(
        `update cards set status = $3, version = version + 1, updated_at = now()
         where id = $1 and version = $2 returning ${columns}`,
        [cardId, input.version, input.status],
      );
      if (!moved) throw await explainMiss(tx, cardId);

      const neighbours = await tx.query<{ id: string }>(
        `select id from cards where board_id = $1 and status = $2 and id <> $3
         order by position, id`,
        [before.boardId, input.status, cardId],
      );
      const order = neighbours.map(({ id }) => id).toSpliced(input.index, 0, cardId);
      await tx.query(
        `update cards set position = ordered.position - 1
         from unnest($1::uuid[]) with ordinality as ordered (id, position)
         where cards.id = ordered.id`,
        [order],
      );
      await recordAudit(tx, actor, 'card.moved', cardId, {
        title: moved.title,
        from: before.status,
        to: moved.status,
      });
      return { ...moved, position: order.indexOf(cardId) };
    });
  }

  async deleteCard(actor: Actor, cardId: string, version: number): Promise<void> {
    requirePermission(actor, 'card:delete');
    await this.db.withTenant(actor.tenantId, async (tx) => {
      const [deleted] = await tx.query<{ title: string }>(
        'delete from cards where id = $1 and version = $2 returning title',
        [cardId, version],
      );
      if (!deleted) throw await explainMiss(tx, cardId);
      await recordAudit(tx, actor, 'card.deleted', cardId, { title: deleted.title });
    });
  }
}

async function findBoard(tx: Tx, boardId: string): Promise<BoardSummary> {
  const [board] = await tx.query<BoardSummary>('select id, name from boards where id = $1', [
    boardId,
  ]);
  if (!board) throw notFound('The board');
  return board;
}

async function findCard(tx: Tx, cardId: string): Promise<Card> {
  const [card] = await tx.query<Card>(`select ${columns} from cards where id = $1`, [cardId]);
  if (!card) throw notFound('The card');
  return card;
}

/** Adding and ordering cards in one board happens one at a time. Other boards are not affected. */
async function lockBoard(tx: Tx, boardId: string): Promise<void> {
  await tx.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [boardId]);
}

/** A write that matched no row means the card is gone or someone else changed it first. */
async function explainMiss(tx: Tx, cardId: string): Promise<AppError> {
  return versionConflict(await findCard(tx, cardId));
}

function versionConflict(current: Card): AppError {
  return new AppError(409, 'version_conflict', 'Someone else changed this card first.', {
    current,
  });
}
