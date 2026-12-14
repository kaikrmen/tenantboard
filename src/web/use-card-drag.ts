import { useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { Card, Status } from '../shared/contract.js';
import type { Place } from './board-state.js';
import { play, settle } from './motion.js';
import { cardElement } from './use-card-motion.js';

const START_DISTANCE = 6;

export interface Drag {
  card: Card;
  /** Where the card would land now. Undefined while it is not over a column. */
  place: Place | undefined;
  width: number;
  /** Where the copy under the pointer has to start, in window coordinates. */
  x: number;
  y: number;
}

/** The place is the number of other cards whose middle is above the pointer. */
function placeAt(board: HTMLElement, cardId: string, x: number, y: number): Place | undefined {
  for (const column of board.querySelectorAll<HTMLElement>('[data-status]')) {
    const { left, right } = column.getBoundingClientRect();
    if (x < left || x > right) continue;
    const index = [...column.querySelectorAll<HTMLElement>('[data-card]')]
      .filter((card) => card.dataset.card !== cardId)
      .map((card) => card.getBoundingClientRect())
      .filter(({ top, height }) => top + height / 2 < y).length;
    return { status: column.dataset.status as Status, index };
  }
  return undefined;
}

/**
 * Dragging with a mouse or a pen. A copy of the card follows the pointer while its slot moves
 * through the board. Touch is left to scrolling, and has the Move button.
 */
export function useCardDrag(
  board: RefObject<HTMLElement | null>,
  onDrop: (card: Card, place: Place) => void,
) {
  const [drag, setDrag] = useState<Drag>();
  const hand = useRef<HTMLDivElement>(null);

  function start(event: PointerEvent<HTMLElement>, card: Card): void {
    const pressed = event.target as Element;
    if (event.button !== 0 || event.pointerType === 'touch' || pressed.closest('.move, .menu')) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const [startX, startY] = [event.clientX, event.clientY];
    const listeners = new AbortController();
    let current: Drag | undefined;

    const follow = (x: number, y: number) => {
      const root = board.current;
      if (!root) return;
      const place = placeAt(root, card.id, x, y);
      const moved = { x: box.left + x - startX, y: box.top + y - startY };
      if (hand.current) hand.current.style.translate = `${moved.x}px ${moved.y}px`;
      const samePlace =
        current?.place?.status === place?.status && current?.place?.index === place?.index;
      if (current && samePlace) {
        Object.assign(current, moved);
        return;
      }
      current = { card, place, width: box.width, ...moved };
      setDrag(current);
    };

    const finish = async (dropped: boolean) => {
      listeners.abort();
      if (!current) return;
      // The click that follows a drag must not open the card.
      const swallow = (click: Event) => click.stopPropagation();
      addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', swallow, { capture: true }));

      const { place, x, y } = current;
      if (dropped && place) onDrop(card, place);
      else setDrag({ ...current, place: undefined });

      await new Promise(requestAnimationFrame);
      const slot = cardElement(board.current, card.id)?.getBoundingClientRect();
      if (slot) {
        await play(
          hand.current,
          [
            { translate: `${x}px ${y}px` },
            { translate: `${slot.left}px ${slot.top}px`, rotate: '0deg', scale: 1 },
          ],
          { duration: 380, easing: settle },
        );
      }
      setDrag(undefined);
    };

    const options = { signal: listeners.signal };
    addEventListener(
      'pointermove',
      ({ clientX, clientY }) => {
        if (current || Math.hypot(clientX - startX, clientY - startY) > START_DISTANCE) {
          follow(clientX, clientY);
        }
      },
      options,
    );
    addEventListener('pointerup', () => void finish(true), options);
    addEventListener('pointercancel', () => void finish(false), options);
    addEventListener('keydown', ({ key }) => key === 'Escape' && void finish(false), options);
  }

  return { drag, hand, start };
}
