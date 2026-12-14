import { useQuery } from '@tanstack/react-query';
import { loadSession } from './api.js';
import { Entrance } from './components/Entrance.js';
import { Notice } from './components/Notice.js';
import { Workspace } from './components/Workspace.js';

export function App() {
  const session = useQuery({ queryKey: ['session'], queryFn: loadSession, staleTime: Infinity });

  if (session.isPending) return <Notice busy>Opening tenantboard</Notice>;
  if (session.isError) {
    return (
      <Notice onRetry={() => session.refetch()}>
        tenantboard could not be opened. {session.error.message}
      </Notice>
    );
  }
  return session.data ? <Workspace session={session.data} /> : <Entrance />;
}
