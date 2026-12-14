import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { Card, Status } from '../../shared/contract.js';
import { request } from '../api.js';
import { explain, useWords } from '../language.js';
import { boardKey } from '../use-board.js';

export function AddCard({ boardId, status }: { boardId: string; status: Status }) {
  const queryClient = useQueryClient();
  const words = useWords();
  const column = words.columns[status];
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
        aria-label={words.newCardIn(column)}
        placeholder={words.newCard}
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit" className="button" disabled={add.isPending}>
        {words.add}
        <span className="visually-hidden"> {words.addTo(column)}</span>
      </button>
      {add.isError && (
        <p className="problem" role="alert">
          {explain(words, add.error)}
        </p>
      )}
    </form>
  );
}
