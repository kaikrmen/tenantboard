import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { Role } from '../../shared/contract.js';
import { request } from '../api.js';
import { Building } from '../art/Building.js';
import { Key } from '../art/Keys.js';
import { Skyline } from '../art/Skyline.js';
import { explain, useWords } from '../language.js';
import { play } from '../motion.js';
import { Footer } from './Footer.js';
import { LanguageSwitch } from './LanguageSwitch.js';

const roles: Role[] = ['viewer', 'editor', 'admin'];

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
  const words = useWords();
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
      <Building lit={lit} words={words} />

      <div className="invitation">
        <LanguageSwitch />
        <h1>
          <span className="visually-hidden">tenantboard. </span>
          {words.pickAKey}
        </h1>
        <p>{words.intro}</p>

        <ul className="key-rack" aria-label={words.keys} aria-busy={busy}>
          {roles.map((role) => (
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
                <strong>{words.roles[role]}</strong>
                <span>{words.roleCan[role]}</span>
              </button>
            </li>
          ))}
        </ul>
        {enter.isError && (
          <p className="problem" role="alert">
            {words.keyStuck} {explain(words, enter.error)}
          </p>
        )}
      </div>
      <Footer />
    </main>
  );
}
