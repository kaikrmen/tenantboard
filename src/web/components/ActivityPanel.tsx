import { useInfiniteQuery } from '@tanstack/react-query';
import type { AuditEntry, Page } from '../../shared/contract.js';
import { request } from '../api.js';
import { Face, Intercom } from '../art/Faces.js';
import { explain, localeOf, useLanguage, useWords } from '../language.js';
import { Notice } from './Notice.js';
import { Panel } from './Panel.js';

export function ActivityPanel({ onClose }: { onClose: () => void }) {
  const words = useWords();
  const time = new Intl.DateTimeFormat(localeOf(useLanguage()), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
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
    <Panel side title={words.activity} onClose={onClose}>
      <Intercom last={entries[0]?.actor} assistants={words.assistants} />
      {log.isPending && <Notice busy>{words.loadingActivity}</Notice>}
      {log.isError && (
        <Notice onRetry={() => log.refetch()}>
          {words.activityFailed} {explain(words, log.error)}
        </Notice>
      )}
      {log.isSuccess && entries.length === 0 && <Notice>{words.nothingYet}</Notice>}
      <ol className="log">
        {entries.map(({ id, actor, action, detail, createdAt }) => (
          <li key={id}>
            <Face actor={actor} />
            <div>
              <p>
                <strong>{actor}</strong> {words.did[action] ?? action}{' '}
                <q>{detail.title ?? detail.name}</q>
                {detail.from &&
                  detail.to &&
                  detail.from !== detail.to &&
                  words.fromTo(words.columns[detail.from], words.columns[detail.to])}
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
          {log.isFetchingNextPage ? words.loading : words.showOlder}
        </button>
      )}
    </Panel>
  );
}
