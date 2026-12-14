import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { ApiKey, KeyScope } from '../../shared/contract.js';
import { request } from '../api.js';
import { Robot } from '../art/Faces.js';
import { explain, useWords } from '../language.js';
import { Notice } from './Notice.js';
import { Panel } from './Panel.js';

export function KeysPanel({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const words = useWords();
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
    <Panel side title={words.apiKeys} onClose={onClose}>
      <Robot canWrite={canWrite} />
      <p>
        {words.keyIntro} <code>{location.origin}/mcp</code>. {words.keyLimit}
      </p>

      <form className="stack" onSubmit={submit}>
        <label>
          {words.name}
          <input
            required
            maxLength={60}
            value={name}
            placeholder={words.nameExample}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={canWrite}
            onChange={(event) => setCanWrite(event.target.checked)}
          />
          {words.allowWriting}
        </label>
        <button type="submit" className="button primary" disabled={create.isPending}>
          {words.createKey}
        </button>
      </form>

      {failure && (
        <p className="problem" role="alert">
          {explain(words, failure)}
        </p>
      )}
      {create.data && (
        <div className="secret" role="status">
          <p>{words.copyNow}</p>
          <code>{create.data.token}</code>
          <button
            type="button"
            className="button"
            onClick={() =>
              navigator.clipboard.writeText(create.data.token).then(() => setCopied(true))
            }
          >
            {copied ? words.copied : words.copyKey}
          </button>
        </div>
      )}

      <h3>{words.activeKeys}</h3>
      {keys.isPending && <Notice busy>{words.loadingKeys}</Notice>}
      {keys.isError && <Notice onRetry={() => keys.refetch()}>{words.keysFailed}</Notice>}
      {keys.data?.length === 0 && <Notice>{words.noKeys}</Notice>}
      <ul className="keys">
        {keys.data?.map((key) => (
          <li key={key.id}>
            <span>
              <strong>{key.name}</strong>
              <small>
                {key.scopes.includes('card:write') ? words.readAndWrite : words.readOnly}
              </small>
            </span>
            <button
              type="button"
              className="button quiet"
              disabled={revoke.isPending}
              onClick={() => revoke.mutate(key.id)}
            >
              {words.revoke}
              <span className="visually-hidden"> {key.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
