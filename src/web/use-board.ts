import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Board, Card } from '../shared/contract.js';
import { request } from './api.js';
import { placeCard, type Place } from './board-state.js';

const REFRESH_MS = 10_000;

export const boardKey = (boardId: string) => ['board', boardId];

export function useBoard(boardId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: boardKey(boardId),
    queryFn: () => request<Board>('GET', `/boards/${boardId}`),
    // Picks up changes made by other people and by assistants, but never during our own move.
    refetchInterval: () => (queryClient.isMutating() > 0 ? false : REFRESH_MS),
  });
}

export interface Move extends Place {
  card: Card;
}

/**
 * Moves show at once and are undone if the server says no. The scope makes quick moves wait
 * for each other, so each one is sent with the version that the one before it produced.
 */
export function useMoveCard(boardId: string, onFailure: (move: Move, error: Error) => void) {
  const queryClient = useQueryClient();
  const queryKey = boardKey(boardId);

  return useMutation({
    scope: { id: boardId },
    onMutate: async ({ card, status, index }: Move) => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData<Board>(queryKey);
      queryClient.setQueryData<Board>(
        queryKey,
        (board) => board && { ...board, cards: placeCard(board.cards, card.id, { status, index }) },
      );
      return { before };
    },
    mutationFn: ({ card, status, index }: Move) => {
      const latest = queryClient
        .getQueryData<Board>(queryKey)
        ?.cards.find(({ id }) => id === card.id);
      const version = latest?.version ?? card.version;
      return request<Card>('POST', `/cards/${card.id}/move`, { status, index, version });
    },
    onSuccess: ({ id, version }) => {
      queryClient.setQueryData<Board>(
        queryKey,
        (board) =>
          board && {
            ...board,
            cards: board.cards.map((card) => (card.id === id ? { ...card, version } : card)),
          },
      );
    },
    onError: (error, move, context) => {
      queryClient.setQueryData(queryKey, context?.before);
      onFailure(move, error);
    },
    onSettled: () => {
      if (queryClient.isMutating() === 1) return queryClient.invalidateQueries({ queryKey });
    },
  });
}
