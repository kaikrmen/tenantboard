import { useQuery } from '@tanstack/react-query';
import { loadSession } from './api.js';
import { Entrance } from './components/Entrance.js';
import { Notice } from './components/Notice.js';
import { Workspace } from './components/Workspace.js';
import { explain, useWords } from './language.js';

export function App() {
  const session = useQuery({ queryKey: ['session'], queryFn: loadSession, staleTime: Infinity });

  const words = useWords();

  if (session.isPending) return <Entrance busy />;
  if (session.isError) {
    return (
      <Notice onRetry={() => session.refetch()}>
        {words.couldNotOpen} {explain(words, session.error)}
      </Notice>
    );
  }
  return session.data ? <Workspace session={session.data} /> : <Entrance />;
}
