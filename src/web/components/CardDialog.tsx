import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { Card } from '../../shared/contract.js';
import { ApiError, request } from '../api.js';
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
        <p>{card.description || 'No description.'}</p>
        <p className="aside">Your key only opens the view. Switch to editor to change cards.</p>
      </Panel>
    );
  }

  return (
    <Panel title="Edit card" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        {newer && (
          <p className="problem" role="alert">
            Someone changed this card while you were editing. Its title is now <q>{newer.title}</q>.
            Your text is still below. Save to replace their version, or close to leave it as it is.
          </p>
        )}
        {failure && !newer && (
          <p className="problem" role="alert">
            {failure.message}
          </p>
        )}
        <label>
          Title
          <input
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Description
          <textarea
            rows={5}
            maxLength={2000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="actions">
          <button type="submit" className="button primary" disabled={busy}>
            Save
          </button>
          {canDelete && (
            <button
              type="button"
              className="button danger"
              disabled={busy}
              onClick={() => (confirming ? remove.mutate() : setConfirming(true))}
            >
              {confirming ? 'Delete for good' : 'Delete'}
            </button>
          )}
        </div>
      </form>
    </Panel>
  );
}
