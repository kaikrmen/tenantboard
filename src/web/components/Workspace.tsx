import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { BoardSummary, Role, SessionInfo } from '../../shared/contract.js';
import { request } from '../api.js';
import { Key } from '../art/Keys.js';
import { SignLogo } from '../art/Sign.js';
import { Roofs } from '../art/Skyline.js';
import { ActivityPanel } from './ActivityPanel.js';
import { BoardView } from './BoardView.js';
import { Footer } from './Footer.js';
import { KeysPanel } from './KeysPanel.js';
import { Notice } from './Notice.js';

const roleLabels: [Role, string][] = [
  ['viewer', 'Viewer'],
  ['editor', 'Editor'],
  ['admin', 'Admin'],
];

export function Workspace({ session }: { session: SessionInfo }) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>();
  const [panel, setPanel] = useState<'activity' | 'keys'>();
  const boards = useQuery({
    queryKey: ['boards'],
    queryFn: () => request<BoardSummary[]>('GET', '/boards'),
  });

  const switchRole = useMutation({
    mutationFn: (role: Role) => request('POST', '/demo/role', { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session'] }),
  });
  const leave = useMutation({
    mutationFn: () => request('DELETE', '/session'),
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(['session'], null);
    },
  });

  const can = new Set(session.permissions);
  const canWrite = can.has('card:write');
  const boardId = selectedId ?? boards.data?.[0]?.id;
  const failure = switchRole.error ?? leave.error;
  const role = switchRole.isPending ? switchRole.variables : session.user.role;

  return (
    <div className="home">
      <header className="roof">
        <Roofs />
        <SignLogo />
        <div className="plate">
          <h1>{session.tenant.name}</h1>
          <Countdown expiresAt={session.tenant.expiresAt} />
        </div>

        {boardId && (
          <label className="picker">
            <span>Board</span>
            <select value={boardId} onChange={(event) => setSelectedId(event.target.value)}>
              {boards.data?.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}

        <fieldset className="key-ring" disabled={switchRole.isPending}>
          <legend>Your key</legend>
          <div>
            {roleLabels.map(([name, label]) => (
              <label key={name}>
                <input
                  type="radio"
                  name="role"
                  checked={role === name}
                  onChange={() => switchRole.mutate(name)}
                />
                <span>
                  <Key role={name} />
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <nav aria-label="Workspace">
          {can.has('audit:read') && (
            <button type="button" className="button" onClick={() => setPanel('activity')}>
              Activity
            </button>
          )}
          {can.has('key:manage') && (
            <button type="button" className="button" onClick={() => setPanel('keys')}>
              API keys
            </button>
          )}
          <button
            type="button"
            className="button quiet"
            disabled={leave.isPending}
            onClick={() => leave.mutate()}
          >
            Leave
          </button>
        </nav>
      </header>

      <main className="flat">
        <p className="ceiling" id="move-help">
          {canWrite ? (
            <>
              Use the Move button on a card
              <span className="with-mouse">
                , drag it, or select it with Tab and press Alt with an arrow key
              </span>
              .
            </>
          ) : (
            'This key lets you look. Take the editor key to move things.'
          )}
        </p>
        {failure && (
          <p className="problem" role="alert">
            {failure.message}
          </p>
        )}
        {boards.isPending && <Notice busy>Opening the door</Notice>}
        {boards.isError && (
          <Notice onRetry={() => boards.refetch()}>
            The boards could not be loaded. {boards.error.message}
          </Notice>
        )}
        {boards.data?.length === 0 && <Notice>This workspace has no boards.</Notice>}
        {boardId && (
          <BoardView
            key={boardId}
            boardId={boardId}
            canWrite={canWrite}
            canDelete={can.has('card:delete')}
          />
        )}
      </main>
      <Footer />

      {panel === 'activity' && <ActivityPanel onClose={() => setPanel(undefined)} />}
      {panel === 'keys' && <KeysPanel onClose={() => setPanel(undefined)} />}
    </div>
  );
}

function Countdown({ expiresAt }: { expiresAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (!expiresAt) return null;
  const total = Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 60_000));
  const [hours, minutes] = [Math.floor(total / 60), total % 60];
  const left = [hours > 0 && `${hours} h`, (minutes > 0 || hours === 0) && `${minutes} min`];
  return <p>Yours for {left.filter(Boolean).join(' ')}, then cleared out</p>;
}
