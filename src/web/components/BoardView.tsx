import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Card } from '../../shared/contract.js';
import { Furniture, Lamp } from '../art/Rooms.js';
import {
  cardsIn,
  columns,
  directions,
  labelOf,
  placeCard,
  stepFrom,
  type Direction,
  type Place,
} from '../board-state.js';
import { useBoard, useMoveCard } from '../use-board.js';
import { useCardDrag } from '../use-card-drag.js';
import { cardElement, refuse, useSlidingCards } from '../use-card-motion.js';
import { AddCard } from './AddCard.js';
import { CardDialog } from './CardDialog.js';
import { CardInHand, CardItem } from './CardItem.js';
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
  const rooms = useRef<HTMLDivElement>(null);
  const refocusId = useRef<string>(undefined);
  const [openCardId, setOpenCardId] = useState<string>();
  const [spoken, setSpoken] = useState('');
  const [problem, setProblem] = useState<string>();

  const move = useMoveCard(boardId, ({ card }, error) => {
    setProblem(`"${card.title}" went back to where it was. ${error.message}`);
    requestAnimationFrame(() => refuse(cardElement(rooms.current, card.id)));
  });
  const { drag, hand, start } = useCardDrag(rooms, moveTo);
  useSlidingCards(rooms);

  // Changing column mounts the card in another list, which would drop keyboard focus.
  useLayoutEffect(() => {
    if (!refocusId.current) return;
    document.getElementById(`card-${refocusId.current}`)?.focus();
    refocusId.current = undefined;
  }, [board.data]);

  if (board.isPending) return <Notice busy>Switching on the lights</Notice>;
  if (!board.data) {
    return (
      <Notice onRetry={() => board.refetch()}>
        The board could not be loaded. {board.error.message}
      </Notice>
    );
  }
  const { cards } = board.data;
  const shown = drag?.place ? placeCard(cards, drag.card.id, drag.place) : cards;
  const openCard = cards.find((card) => card.id === openCardId);

  function moveTo(card: Card, place: Place) {
    const target = cardsIn(cards, place.status);
    if (target[place.index]?.id === card.id) return;
    setProblem(undefined);
    move.mutate({ card, ...place });
    const size = target.length + (card.status === place.status ? 0 : 1);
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

  return (
    <>
      <div ref={rooms} className="rooms">
        {columns.map(({ status, label }) => {
          const column = cardsIn(shown, status);
          return (
            <section
              key={status}
              className="room"
              data-status={status}
              data-lit={column.length > 0}
              data-target={drag?.place?.status === status || undefined}
              aria-labelledby={`column-${status}`}
            >
              <div className="lamp-cone" aria-hidden="true" />
              <Lamp />
              <h2 id={`column-${status}`}>
                {label} <span>{column.length}</span>
              </h2>
              {column.length === 0 && <p className="empty">Nobody in here yet.</p>}
              <ul>
                {column.map((card) => (
                  <CardItem
                    key={card.id}
                    card={card}
                    canWrite={canWrite}
                    directions={directions.filter((way) => stepFrom(cards, card, way))}
                    isSlot={card.id === drag?.card.id}
                    onOpen={() => setOpenCardId(card.id)}
                    onStep={(direction) => step(card, direction)}
                    onKeyDown={(event) => onKeyDown(event, card)}
                    onPointerDown={(event) => start(event, card)}
                  />
                ))}
              </ul>
              {canWrite && <AddCard boardId={boardId} status={status} />}
              <Furniture status={status} />
            </section>
          );
        })}
      </div>

      {drag && (
        <div
          ref={hand}
          className="in-hand"
          style={{ inlineSize: drag.width, translate: `${drag.x}px ${drag.y}px` }}
          aria-hidden="true"
        >
          <CardInHand card={drag.card} />
        </div>
      )}
      <p className="visually-hidden" role="status">
        {spoken}
      </p>
      {problem && (
        <div className="toast" role="alert">
          <p>{problem}</p>
          <button type="button" className="button" onClick={() => setProblem(undefined)}>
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
