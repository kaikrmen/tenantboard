import { useLayoutEffect, useRef, type RefObject } from 'react';
import { play, settle } from './motion.js';

interface Spot {
  left: number;
  top: number;
}

/** Where the layout puts a card, ignoring any movement that is still playing. */
function spotOf(element: HTMLElement, root: HTMLElement): Spot {
  const spot = { left: 0, top: 0 };
  let current: HTMLElement | null = element;
  while (current && current !== root) {
    spot.left += current.offsetLeft;
    spot.top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return spot;
}

export const cardElement = (root: ParentNode | null, cardId: string) =>
  root?.querySelector<HTMLElement>(`[data-card="${cardId}"]`) ?? null;

/**
 * Cards slide to their new place whenever the order changes, whoever changed it. After each
 * render the new places are compared with the last ones and the difference is played back.
 */
export function useSlidingCards(board: RefObject<HTMLElement | null>): void {
  const spots = useRef<Map<string, Spot>>(undefined);

  useLayoutEffect(() => {
    const root = board.current;
    if (!root) return;
    const before = spots.current;
    const now = new Map<string, Spot>();
    for (const card of root.querySelectorAll<HTMLElement>('[data-card]')) {
      const id = card.dataset.card!;
      const spot = spotOf(card, root);
      now.set(id, spot);
      // The slot of a dragged card has to be where it says it is.
      if (!before || 'slot' in card.dataset) continue;

      const from = before.get(id);
      if (!from) {
        void play(card, [{ opacity: 0, scale: 0.8 }, {}], { duration: 260, easing: 'ease-out' });
        continue;
      }
      const [x, y] = [from.left - spot.left, from.top - spot.top];
      if (x === 0 && y === 0) continue;
      // Added to what already plays, so a card that changes its mind halfway does not jump.
      void play(card, [{ translate: `${x}px ${y}px` }, { translate: '0 0' }], {
        duration: 420,
        easing: settle,
        composite: 'add',
        fill: 'backwards',
      });
    }
    spots.current = now;
  });
}

/** The server said no: the card that came back shakes its head. */
export function refuse(card: Element | null): void {
  void play(
    card,
    [0, -5, 4, -3, 2, 0].map((degrees) => ({ rotate: `${degrees}deg` })),
    { duration: 520, delay: 260, easing: 'ease-out', fill: 'none' },
  );
}
