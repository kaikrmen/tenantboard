import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { BoardSummary, Role, SessionInfo } from '../../shared/contract.js';
import { request } from '../api.js';
import { ActivityPanel } from './ActivityPanel.js';
import { BoardView } from './BoardView.js';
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
  const boardId = selectedId ?? boards.data?.[0]?.id;
  const failure = switchRole.error ?? leave.error;

  return (
    <>
      <header className="bar">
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

        <fieldset className="roles" disabled={switchRole.isPending}>
          <legend>Your role</legend>
          <div>
            {roleLabels.map(([role, label]) => (
              <label key={role}>
                <input
                  type="radio"
                  name="role"
                  checked={session.user.role === role}
                  onChange={() => switchRole.mutate(role)}
                />
                <span>{label}</span>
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

      <main className="desk">
        {failure && (
          <p className="problem" role="alert">
            {failure.message}
          </p>
        )}
        {boards.isPending && <Notice busy>Loading boards</Notice>}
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
            canWrite={can.has('card:write')}
            canDelete={can.has('card:delete')}
          />
        )}
      </main>

      {panel === 'activity' && <ActivityPanel onClose={() => setPanel(undefined)} />}
      {panel === 'keys' && <KeysPanel onClose={() => setPanel(undefined)} />}
    </>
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
  const hours = Math.floor(total / 60);
  return (
    <p>
      Demo workspace, deleted in {hours > 0 && `${hours} h `}
      {total % 60} min
    </p>
  );
}
