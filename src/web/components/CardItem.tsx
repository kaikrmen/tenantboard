import { useRef, type KeyboardEvent } from 'react';
import type { Card } from '../../shared/contract.js';
import type { Direction } from '../board-state.js';

interface CardItemProps {
  card: Card;
  canWrite: boolean;
  directions: Direction[];
  dragging: boolean;
  dropBefore: boolean;
  onOpen: () => void;
  onStep: (direction: Direction) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

const stepLabels: Record<Direction, string> = {
  up: 'Up',
  down: 'Down',
  left: 'Left one column',
  right: 'Right one column',
};

export function CardItem({
  card,
  canWrite,
  directions,
  dragging,
  dropBefore,
  onOpen,
  onStep,
  onKeyDown,
  onDragStart,
  onDragEnd,
}: CardItemProps) {
  const menu = useRef<HTMLDivElement>(null);

  return (
    <li
      className="card"
      data-card={card.id}
      data-dragging={dragging || undefined}
      data-drop-before={dropBefore || undefined}
      draggable={canWrite}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', card.title);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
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
            Move<span className="visually-hidden"> {card.title}</span>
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
                {stepLabels[direction]}
              </button>
            ))}
          </div>
        </>
      )}
      {card.description && <p>{card.description}</p>}
    </li>
  );
}
