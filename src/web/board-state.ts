import type { Card, Status } from '../shared/contract.js';

export const columns: { status: Status; label: string }[] = [
  { status: 'backlog', label: 'Backlog' },
  { status: 'doing', label: 'Doing' },
  { status: 'review', label: 'Review' },
  { status: 'done', label: 'Done' },
];

export const labelOf = (status: Status) =>
  columns.find((column) => column.status === status)!.label;

export interface Place {
  status: Status;
  index: number;
}

export const directions = ['up', 'down', 'left', 'right'] as const;
export type Direction = (typeof directions)[number];

export function cardsIn(cards: Card[], status: Status): Card[] {
  return cards
    .filter((card) => card.status === status)
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

/** The same reordering the server does, applied at once so the card moves under the pointer. */
export function placeCard(cards: Card[], cardId: string, { status, index }: Place): Card[] {
  const moving = cards.find((card) => card.id === cardId);
  if (!moving) return cards;
  const others = cards.filter((card) => card.id !== cardId);
  const column = cardsIn(others, status)
    .toSpliced(index, 0, { ...moving, status })
    .map((card, position) => ({ ...card, position }));
  return [...others.filter((card) => card.status !== status), ...column];
}

/** Where one step in a direction leads, or null at the edge of the board. */
export function stepFrom(cards: Card[], card: Card, direction: Direction): Place | null {
  const siblings = cardsIn(cards, card.status);
  const index = siblings.findIndex(({ id }) => id === card.id);
  if (direction === 'up') return index > 0 ? { status: card.status, index: index - 1 } : null;
  if (direction === 'down') {
    return index < siblings.length - 1 ? { status: card.status, index: index + 1 } : null;
  }
  const from = columns.findIndex(({ status }) => status === card.status);
  const target = columns[from + (direction === 'left' ? -1 : 1)];
  if (!target) return null;
  return {
    status: target.status,
    index: Math.min(index, cardsIn(cards, target.status).length),
  };
}
