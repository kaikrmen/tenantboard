import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { Card, Status } from '../../shared/contract.js';
import { request } from '../api.js';
import { labelOf } from '../board-state.js';
import { boardKey } from '../use-board.js';

export function AddCard({ boardId, status }: { boardId: string; status: Status }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const add = useMutation({
    mutationFn: () => request<Card>('POST', `/boards/${boardId}/cards`, { title, status }),
    onSuccess: () => {
      setTitle('');
      return queryClient.invalidateQueries({ queryKey: boardKey(boardId) });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim()) add.mutate();
  }

  return (
    <form className="add" onSubmit={submit}>
      <input
        aria-label={`New card in ${labelOf(status)}`}
        placeholder="New card"
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit" className="button" disabled={add.isPending}>
        Add<span className="visually-hidden"> to {labelOf(status)}</span>
      </button>
      {add.isError && (
        <p className="problem" role="alert">
          {add.error.message}
        </p>
      )}
    </form>
  );
}
