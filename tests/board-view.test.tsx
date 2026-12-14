// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Board, Card, MoveCardInput, Status } from '../src/shared/contract.js';
import { placeCard, stepFrom } from '../src/web/board-state.js';
import { BoardView } from '../src/web/components/BoardView.js';
import { LanguageSwitch } from '../src/web/components/LanguageSwitch.js';
import { firstLanguage, switchLanguage } from '../src/web/language.js';

const card = (id: string, status: Status, position: number): Card => ({
  id,
  boardId: 'b1',
  title: `Card ${id}`,
  description: '',
  status,
  position,
  version: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

/** A stand-in for the API that keeps one board and lets a test decide how writes end. */
class FakeApi {
  board: Board = {
    id: 'b1',
    name: 'Board',
    cards: [card('a', 'backlog', 0), card('b', 'backlog', 1), card('c', 'doing', 0)],
  };
  writes: { path: string; body: unknown }[] = [];
  onWrite: () => Promise<Response> | undefined = () => undefined;

  fetch = async (path: string, init: RequestInit): Promise<Response> => {
    if (init.method === 'GET') return Response.json(this.board);
    const body = JSON.parse(init.body as string) as MoveCardInput;
    this.writes.push({ path, body });
    const override = await this.onWrite();
    if (override) return override;
    const id = path.split('/')[3]!;
    const cards = placeCard(this.board.cards, id, body);
    this.board = {
      ...this.board,
      cards: cards.map((item) => (item.id === id ? { ...item, version: body.version + 1 } : item)),
    };
    return Response.json(this.board.cards.find((item) => item.id === id));
  };
}

const conflict = (current: Card) =>
  Response.json(
    {
      status: 409,
      code: 'version_conflict',
      detail: 'Someone else changed this card first.',
      current,
    },
    { status: 409 },
  );

let api: FakeApi;

function show(canWrite = true) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BoardView boardId="b1" canWrite={canWrite} canDelete={false} />
    </QueryClientProvider>,
  );
}

const titlesIn = (column: string) =>
  within(screen.getByRole('region', { name: new RegExp(column) }))
    .queryAllByRole('button', { name: /^Card/ })
    .map((button) => button.textContent);

beforeEach(() => {
  api = new FakeApi();
  vi.stubGlobal('fetch', api.fetch);
  // jsdom has no animations, so the board runs as it does for people who prefer less movement.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('moving cards with the keyboard', () => {
  it('shows the move before the server answers, announces it and keeps focus', async () => {
    let answer = () => {};
    api.onWrite = () => new Promise((resolve) => (answer = () => resolve(undefined as never)));
    show();
    (await screen.findByRole('button', { name: 'Card a' })).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');

    expect(titlesIn('Doing')).toEqual(['Card a', 'Card c']);
    expect(screen.getByText('Card a: Doing, 1 of 2.')).toBeDefined();
    expect(document.activeElement?.textContent).toBe('Card a');
    expect(api.writes).toEqual([
      { path: '/api/cards/a/move', body: { status: 'doing', index: 0, version: 1 } },
    ]);
    answer();
    await waitFor(() => expect(api.board.cards.find(({ id }) => id === 'a')?.version).toBe(2));
  });

  it('puts the card back and explains why when the server refuses', async () => {
    api.onWrite = async () => conflict(api.board.cards[0]!);
    show();
    (await screen.findByRole('button', { name: 'Card a' })).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');

    expect((await screen.findByRole('alert')).textContent).toContain(
      '"Card a" went back to where it was. Someone else changed this card first.',
    );
    expect(titlesIn('Backlog')).toEqual(['Card a', 'Card b']);
  });

  it('sends quick moves one after another, each with the version of the last', async () => {
    show();
    (await screen.findByRole('button', { name: 'Card a' })).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{ArrowRight}{ArrowRight}{/Alt}');

    await waitFor(() => expect(api.writes).toHaveLength(3));
    expect(api.writes.map(({ body }) => (body as MoveCardInput).version)).toEqual([1, 2, 3]);
    await waitFor(() => expect(titlesIn('Done')).toEqual(['Card a']));
  });
});

describe('board states', () => {
  it('offers a viewer nothing that would be refused', async () => {
    show(false);
    await screen.findByRole('button', { name: 'Card a' });
    expect(screen.queryByRole('button', { name: /Move|Add/ })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('explains a failed load and recovers on retry', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
    show();
    const retry = await screen.findByRole('button', { name: 'Try again' });
    vi.stubGlobal('fetch', api.fetch);
    await userEvent.click(retry);
    expect(await screen.findByRole('button', { name: 'Card a' })).toBeDefined();
  });

  it('has no accessibility violations that axe can detect', async () => {
    const { container } = show();
    await screen.findByRole('button', { name: 'Card a' });
    const { violations } = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(violations).toEqual([]);
  });
});

describe('placing cards', () => {
  const cards = [card('a', 'backlog', 0), card('b', 'backlog', 1), card('c', 'doing', 0)];

  it('stops at the edges of the board', () => {
    expect(stepFrom(cards, cards[0]!, 'up')).toBeNull();
    expect(stepFrom(cards, cards[0]!, 'left')).toBeNull();
    expect(stepFrom(cards, cards[1]!, 'down')).toBeNull();
    expect(stepFrom(cards, cards[1]!, 'right')).toEqual({ status: 'doing', index: 1 });
  });

  it('leaves the board alone when the card is gone', () => {
    expect(placeCard(cards, 'missing', { status: 'done', index: 0 })).toBe(cards);
  });
});

describe('language', () => {
  afterEach(async () => {
    await switchLanguage('en');
    localStorage.clear();
  });

  it('is English on a first visit, also in a Spanish browser', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('es-MX');
    expect(firstLanguage()).toBe('en');
  });

  it('follows the address first and the last choice after that', () => {
    localStorage.setItem('tenantboard.language', 'es');
    expect(firstLanguage()).toBe('es');
    history.replaceState(null, '', '/?lang=en');
    expect(firstLanguage()).toBe('en');
    history.replaceState(null, '', '/?lang=xx');
    expect(firstLanguage()).toBe('es');
    history.replaceState(null, '', '/');
  });

  it('translates the board, its announcements and its errors', async () => {
    api.onWrite = async () => conflict(api.board.cards[0]!);
    render(<LanguageSwitch />);
    show();
    await screen.findByRole('button', { name: 'Card a' });
    await userEvent.click(screen.getByRole('button', { name: 'Español' }));

    expect(document.documentElement.lang).toBe('es');
    expect(location.search).toBe('?lang=es');
    expect(localStorage.getItem('tenantboard.language')).toBe('es');
    screen.getByRole('button', { name: 'Card a' }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(screen.getByText('Card a: En curso, 1 de 2.')).toBeDefined();
    expect((await screen.findByRole('alert')).textContent).toContain(
      '"Card a" volvió a su lugar. Alguien más cambió esta tarjeta antes.',
    );
  });
});
