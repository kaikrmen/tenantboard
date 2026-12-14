import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import type { Card } from '../../shared/contract.js';
import type { Direction } from '../board-state.js';
import { useWords } from '../language.js';

interface CardItemProps {
  card: Card;
  canWrite: boolean;
  directions: Direction[];
  /** True while a copy of this card is in the visitor's hand. */
  isSlot: boolean;
  onOpen: () => void;
  onStep: (direction: Direction) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
}

export function CardItem({
  card,
  canWrite,
  directions,
  isSlot,
  onOpen,
  onStep,
  onKeyDown,
  onPointerDown,
}: CardItemProps) {
  const menu = useRef<HTMLDivElement>(null);
  const words = useWords();

  return (
    <li
      className="card"
      data-card={card.id}
      data-movable={canWrite || undefined}
      data-slot={isSlot || undefined}
      onPointerDown={canWrite ? onPointerDown : undefined}
    >
      <button
        type="button"
        id={`card-${card.id}`}
        className="card-title"
        aria-describedby={canWrite ? 'move-help' : undefined}
        onClick={onOpen}
        onKeyDown={onKeyDown}
      >
        {card.title}
      </button>
      {canWrite && (
        <>
          <button type="button" className="move" popoverTarget={`move-${card.id}`}>
            {words.move}
            <span className="visually-hidden"> {card.title}</span>
          </button>
          <div ref={menu} id={`move-${card.id}`} className="menu" popover="auto">
            {directions.map((direction) => (
              <button
                key={direction}
                type="button"
                onClick={() => {
                  menu.current?.hidePopover();
                  onStep(direction);
                }}
              >
                {words.steps[direction]}
              </button>
            ))}
          </div>
        </>
      )}
      {card.description && <p>{card.description}</p>}
    </li>
  );
}

/** What the visitor holds while dragging: the same paper, without anything to press. */
export function CardInHand({ card }: { card: Card }) {
  return (
    <div className="card">
      <span className="card-title">{card.title}</span>
      {card.description && <p>{card.description}</p>}
    </div>
  );
}
