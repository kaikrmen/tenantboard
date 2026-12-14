import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { Card } from '../../shared/contract.js';
import { ApiError, request } from '../api.js';
import { explain, useWords } from '../language.js';
import { boardKey } from '../use-board.js';
import { Panel } from './Panel.js';

interface CardDialogProps {
  card: Card;
  canWrite: boolean;
  canDelete: boolean;
  onClose: () => void;
}

export function CardDialog({ card, canWrite, canDelete, onClose }: CardDialogProps) {
  const queryClient = useQueryClient();
  const words = useWords();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  // The version the person started from, not the one a background refresh may bring in.
  const [version, setVersion] = useState(card.version);
  const [newer, setNewer] = useState<Card>();
  const [confirming, setConfirming] = useState(false);

  /** Keeps what was typed and shows the other version, so the person decides what wins. */
  function onError(error: Error) {
    if (!(error instanceof ApiError) || !error.current) return;
    setNewer(error.current);
    setVersion(error.current.version);
    setConfirming(false);
  }
  async function onSuccess() {
    await queryClient.invalidateQueries({ queryKey: boardKey(card.boardId) });
    onClose();
  }
  const save = useMutation({
    mutationFn: () => request('PATCH', `/cards/${card.id}`, { title, description, version }),
    onSuccess,
    onError,
  });
  const remove = useMutation({
    mutationFn: () => request('DELETE', `/cards/${card.id}?version=${version}`),
    onSuccess,
    onError,
  });
  const busy = save.isPending || remove.isPending;
  const failure = save.error ?? remove.error;

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  if (!canWrite) {
    return (
      <Panel title={card.title} onClose={onClose}>
        <p>{card.description || words.noDescription}</p>
        <p className="aside">{words.viewOnly}</p>
      </Panel>
    );
  }

  return (
    <Panel title={words.editCard} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        {newer && (
          <p className="problem" role="alert">
            {words.changedMeanwhile} <q>{newer.title}</q>. {words.yourTextIsSafe}
          </p>
        )}
        {failure && !newer && (
          <p className="problem" role="alert">
            {explain(words, failure)}
          </p>
        )}
        <label>
          {words.cardTitle}
          <input
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          {words.cardDescription}
          <textarea
            rows={5}
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="actions">
          <button type="submit" className="button primary" disabled={busy}>
            {words.save}
          </button>
          {canDelete && (
            <button
              type="button"
              className="button danger"
              disabled={busy}
              onClick={() => (confirming ? remove.mutate() : setConfirming(true))}
            >
              {confirming ? words.deleteForGood : words.delete}
            </button>
          )}
        </div>
      </form>
    </Panel>
  );
}
