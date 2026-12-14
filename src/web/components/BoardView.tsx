import { useLayoutEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import type { Card, Status } from '../../shared/contract.js';
import {
  cardsIn,
  columns,
  directions,
  labelOf,
  stepFrom,
  type Direction,
  type Place,
} from '../board-state.js';
import { useBoard, useMoveCard } from '../use-board.js';
import { AddCard } from './AddCard.js';
import { CardDialog } from './CardDialog.js';
import { CardItem } from './CardItem.js';
import { Notice } from './Notice.js';

interface BoardViewProps {
  boardId: string;
  canWrite: boolean;
  canDelete: boolean;
}

const arrows: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export function BoardView({ boardId, canWrite, canDelete }: BoardViewProps) {
  const board = useBoard(boardId);
  const [openCardId, setOpenCardId] = useState<string>();
  const [dragged, setDragged] = useState<Card>();
  const [dropAt, setDropAt] = useState<Place>();
  const [spoken, setSpoken] = useState('');
  const [problem, setProblem] = useState<string>();
  const refocusId = useRef<string>(undefined);

  const move = useMoveCard(boardId, ({ card }, error) => {
    setProblem(`"${card.title}" went back to where it was. ${error.message}`);
  });

  // Changing column mounts the card in another list, which would drop keyboard focus.
  useLayoutEffect(() => {
    if (!refocusId.current) return;
    document.getElementById(`card-${refocusId.current}`)?.focus();
    refocusId.current = undefined;
  }, [board.data]);

  if (board.isPending) return <Notice busy>Loading cards</Notice>;
  if (!board.data) {
    return (
      <Notice onRetry={() => board.refetch()}>
        The board could not be loaded. {board.error.message}
      </Notice>
    );
  }
  const { cards } = board.data;
  const openCard = cards.find((card) => card.id === openCardId);

  function moveTo(card: Card, place: Place) {
    setProblem(undefined);
    move.mutate({ card, ...place });
    const size = cardsIn(cards, place.status).length + (card.status === place.status ? 0 : 1);
    setSpoken(`${card.title}: ${labelOf(place.status)}, ${place.index + 1} of ${size}.`);
  }

  function step(card: Card, direction: Direction) {
    const place = stepFrom(cards, card, direction);
    if (!place) {
      setSpoken(`${card.title} cannot move further ${direction}.`);
      return;
    }
    refocusId.current = card.id;
    moveTo(card, place);
  }

  function onKeyDown(event: KeyboardEvent, card: Card) {
    const direction = arrows[event.key];
    if (!canWrite || !event.altKey || !direction) return;
    event.preventDefault();
    step(card, direction);
  }

  /** The drop place is the number of other cards whose middle is above the pointer. */
  function onDragOver(event: DragEvent<HTMLElement>, status: Status) {
    if (!dragged) return;
    event.preventDefault();
    const index = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-card]')]
      .filter((item) => item.dataset.card !== dragged.id)
      .map((item) => item.getBoundingClientRect())
      .filter(({ top, height }) => top + height / 2 < event.clientY).length;
    if (dropAt?.status !== status || dropAt.index !== index) setDropAt({ status, index });
  }

  function endDrag() {
    setDragged(undefined);
    setDropAt(undefined);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    if (dragged && dropAt) moveTo(dragged, dropAt);
    endDrag();
  }

  return (
    <>
      {canWrite && (
        <p className="hint" id="move-help">
          Use the Move button on a card
          <span className="with-mouse">
            , drag it, or select it with Tab and press Alt with an arrow key
          </span>
          .
        </p>
      )}
      <div className="board">
        {columns.map(({ status, label }) => {
          const column = cardsIn(cards, status);
          const others = column.filter((card) => card.id !== dragged?.id);
          const marker = dropAt?.status === status ? dropAt.index : undefined;
          return (
            <section
              key={status}
              className="folder"
              data-status={status}
              aria-labelledby={`column-${status}`}
              onDragOver={(event) => onDragOver(event, status)}
              onDrop={onDrop}
            >
              <h2 id={`column-${status}`}>
                {label} <span>{column.length}</span>
              </h2>
              <div className="pocket" data-drop-end={marker === others.length || undefined}>
                {column.length === 0 && <p>No cards here.</p>}
                <ul>
                  {column.map((card) => (
                    <CardItem
                      key={card.id}
                      card={card}
                      canWrite={canWrite}
                      directions={directions.filter((way) => stepFrom(cards, card, way))}
                      dragging={card.id === dragged?.id}
                      dropBefore={marker !== undefined && others[marker]?.id === card.id}
                      onOpen={() => setOpenCardId(card.id)}
                      onStep={(direction) => step(card, direction)}
                      onKeyDown={(event) => onKeyDown(event, card)}
                      onDragStart={() => setDragged(card)}
                      onDragEnd={endDrag}
                    />
                  ))}
                </ul>
                {canWrite && <AddCard boardId={boardId} status={status} />}
              </div>
            </section>
          );
        })}
      </div>

      <p className="visually-hidden" role="status">
        {spoken}
      </p>
      {problem && (
        <div className="toast" role="alert">
          <p>{problem}</p>
          <button type="button" className="button quiet" onClick={() => setProblem(undefined)}>
            Dismiss
          </button>
        </div>
      )}
      {openCard && (
        <CardDialog
          key={openCard.id}
          card={openCard}
          canWrite={canWrite}
          canDelete={canDelete}
          onClose={() => setOpenCardId(undefined)}
        />
      )}
    </>
  );
}
