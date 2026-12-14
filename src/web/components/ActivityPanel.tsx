import { useInfiniteQuery } from '@tanstack/react-query';
import type { AuditEntry, Page } from '../../shared/contract.js';
import { request } from '../api.js';
import { Face, Intercom } from '../art/Faces.js';
import { Notice } from './Notice.js';
import { Panel } from './Panel.js';

const verbs: Record<string, string> = {
  'card.created': 'added the card',
  'card.updated': 'edited the card',
  'card.moved': 'moved the card',
  'card.deleted': 'deleted the card',
  'key.created': 'created the API key',
  'key.revoked': 'revoked the API key',
};

const time = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export function ActivityPanel({ onClose }: { onClose: () => void }) {
  const log = useInfiniteQuery({
    queryKey: ['audit'],
    queryFn: ({ pageParam }) =>
      request<Page<AuditEntry>>('GET', `/audit?limit=15${pageParam && `&cursor=${pageParam}`}`),
    initialPageParam: '',
    getNextPageParam: (page) => page.nextCursor,
    gcTime: 0,
  });
  const entries = log.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Panel side title="Activity" onClose={onClose}>
      <Intercom last={entries[0]?.actor} />
      {log.isPending && <Notice busy>Loading activity</Notice>}
      {log.isError && (
        <Notice onRetry={() => log.refetch()}>
          The activity log could not be loaded. {log.error.message}
        </Notice>
      )}
      {log.isSuccess && entries.length === 0 && (
        <Notice>Nothing has changed yet. Move a card and it will show up here.</Notice>
      )}
      <ol className="log">
        {entries.map(({ id, actor, action, detail, createdAt }) => (
          <li key={id}>
            <Face actor={actor} />
            <div>
              <p>
                <strong>{actor}</strong> {verbs[action] ?? action}{' '}
                <q>{detail.title ?? detail.name}</q>
                {detail.from !== detail.to && ` from ${detail.from} to ${detail.to}`}
              </p>
              <time dateTime={createdAt}>{time.format(new Date(createdAt))}</time>
            </div>
          </li>
        ))}
      </ol>
      {log.hasNextPage && (
        <button
          type="button"
          className="button"
          disabled={log.isFetchingNextPage}
          onClick={() => log.fetchNextPage()}
        >
          {log.isFetchingNextPage ? 'Loading' : 'Show older'}
        </button>
      )}
    </Panel>
  );
}
