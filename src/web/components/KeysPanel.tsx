import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { ApiKey, KeyScope } from '../../shared/contract.js';
import { request } from '../api.js';
import { Robot } from '../art/Faces.js';
import { Notice } from './Notice.js';
import { Panel } from './Panel.js';

export function KeysPanel({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [canWrite, setCanWrite] = useState(false);
  const [copied, setCopied] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['keys'] });

  const keys = useQuery({
    queryKey: ['keys'],
    queryFn: () => request<ApiKey[]>('GET', '/api-keys'),
  });
  const create = useMutation({
    mutationFn: () => {
      const scopes: KeyScope[] = canWrite ? ['board:read', 'card:write'] : ['board:read'];
      return request<ApiKey & { token: string }>('POST', '/api-keys', { name, scopes });
    },
    onSuccess: () => {
      setName('');
      setCopied(false);
      return refresh();
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => request('DELETE', `/api-keys/${id}`),
    onSettled: refresh,
  });
  const failure = create.error ?? revoke.error;

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate();
  }

  return (
    <Panel side title="API keys" onClose={onClose}>
      <Robot canWrite={canWrite} />
      <p>
        A key lets an assistant use this workspace through the MCP endpoint at{' '}
        <code>{location.origin}/mcp</code>. It never sees other workspaces.
      </p>

      <form className="stack" onSubmit={submit}>
        <label>
          Name
          <input
            required
            maxLength={60}
            value={name}
            placeholder="Planning assistant"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={canWrite}
            onChange={(event) => setCanWrite(event.target.checked)}
          />
          Allow adding, editing and moving cards
        </label>
        <button type="submit" className="button primary" disabled={create.isPending}>
          Create key
        </button>
      </form>

      {failure && (
        <p className="problem" role="alert">
          {failure.message}
        </p>
      )}
      {create.data && (
        <div className="secret" role="status">
          <p>Copy this key now. Only a hash is stored, so it cannot be shown again.</p>
          <code>{create.data.token}</code>
          <button
            type="button"
            className="button"
            onClick={() =>
              navigator.clipboard.writeText(create.data.token).then(() => setCopied(true))
            }
          >
            {copied ? 'Copied' : 'Copy key'}
          </button>
        </div>
      )}

      <h3>Active keys</h3>
      {keys.isPending && <Notice busy>Loading keys</Notice>}
      {keys.isError && (
        <Notice onRetry={() => keys.refetch()}>The keys could not be loaded.</Notice>
      )}
      {keys.data?.length === 0 && <Notice>No keys yet.</Notice>}
      <ul className="keys">
        {keys.data?.map((key) => (
          <li key={key.id}>
            <span>
              <strong>{key.name}</strong>
              <small>{key.scopes.includes('card:write') ? 'Read and write' : 'Read only'}</small>
            </span>
            <button
              type="button"
              className="button quiet"
              disabled={revoke.isPending}
              onClick={() => revoke.mutate(key.id)}
            >
              Revoke<span className="visually-hidden"> {key.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
