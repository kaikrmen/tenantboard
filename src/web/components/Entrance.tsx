import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { Role } from '../../shared/contract.js';
import { request } from '../api.js';
import { Building } from '../art/Building.js';
import { Key } from '../art/Keys.js';
import { Skyline } from '../art/Skyline.js';
import { play } from '../motion.js';
import { Footer } from './Footer.js';

const keys: { role: Role; title: string; can: string }[] = [
  { role: 'viewer', title: 'Viewer', can: 'Look at the boards. The server refuses every change.' },
  { role: 'editor', title: 'Editor', can: 'Add, edit and move cards.' },
  {
    role: 'admin',
    title: 'Admin',
    can: 'All of that, plus delete cards, read the log and let an AI assistant in.',
  },
];

/** Carries the chosen key from its hook to the lock of the empty flat. */
async function flyToLock(key: Element): Promise<void> {
  const lock = document.getElementById('lock');
  if (!lock) return;
  const from = key.getBoundingClientRect();
  const to = lock.getBoundingClientRect();
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  await play(
    key,
    [
      { transform: 'none', easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
      {
        transform: `translate(${x * 0.45}px, ${y * 0.5 - 130}px) rotate(-50deg) scale(0.85)`,
        offset: 0.4,
        easing: 'cubic-bezier(0.4, 0, 0.4, 1)',
      },
      { transform: `translate(${x}px, ${y}px) rotate(-90deg) scale(0.26)`, offset: 0.78 },
      { transform: `translate(${x}px, ${y}px) rotate(-200deg) scale(0.26)` },
    ].map((frame) => ({ ...frame, transformOrigin: '50% 50%' })),
    { duration: 1000 },
  );
}

/** Walks in: the whole street grows around the empty flat until its wall fills the screen. */
async function stepInside(scene: HTMLElement | null): Promise<void> {
  const flat = document.getElementById('your-flat')?.getBoundingClientRect();
  if (!scene || !flat) return;
  scene.style.transformOrigin = `${flat.left + flat.width / 2}px ${flat.top + flat.height / 2 + scrollY}px`;
  await play(
    scene,
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(1.5)', opacity: 1, offset: 0.55 },
      { transform: 'scale(2.6)', opacity: 0 },
    ],
    { duration: 620, delay: 380, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
  );
}

export function Entrance({ busy = false }: { busy?: boolean }) {
  const queryClient = useQueryClient();
  const scene = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(false);

  const enter = useMutation({
    mutationFn: async ({ role, key }: { role: Role; key: Element }) => {
      await Promise.all([request('POST', '/demo/session', { role }), flyToLock(key)]);
    },
    onSuccess: async () => {
      setLit(true);
      await stepInside(scene.current);
      await queryClient.invalidateQueries({ queryKey: ['session'] });
    },
    onError: (_, { key }) => key.getAnimations().forEach((animation) => animation.cancel()),
  });

  return (
    <main ref={scene} className="entrance">
      <Skyline />
      <Building lit={lit} />

      <div className="invitation">
        <h1>
          <span className="visually-hidden">tenantboard. </span>
          Pick a key to your own flat
        </h1>
        <p>
          tenantboard is a project board for people and AI assistants. Everyone who visits lives in
          the same database, like tenants in one building, and nobody can see through the walls.
          Your flat comes with sample cards and is cleared out after two hours.
        </p>

        <ul className="key-rack" aria-label="Keys" aria-busy={busy}>
          {keys.map(({ role, title, can }) => (
            <li key={role}>
              <button
                type="button"
                disabled={busy || enter.isPending || enter.isSuccess}
                data-used={(enter.variables?.role === role && !enter.isError) || undefined}
                onClick={(event) =>
                  enter.mutate({ role, key: event.currentTarget.querySelector('.key')! })
                }
              >
                <Key role={role} />
                <strong>{title}</strong>
                <span>{can}</span>
              </button>
            </li>
          ))}
        </ul>
        {enter.isError && (
          <p className="problem" role="alert">
            The key did not turn. {enter.error.message}
          </p>
        )}
      </div>
      <Footer />
    </main>
  );
}
