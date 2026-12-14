import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Role } from '../../shared/contract.js';
import { request } from '../api.js';

const entrances: { role: Role; title: string; can: string }[] = [
  {
    role: 'admin',
    title: 'Admin',
    can: 'Everything an editor can do, plus delete cards, read the activity log and create API keys.',
  },
  { role: 'editor', title: 'Editor', can: 'Add, edit and move cards.' },
  { role: 'viewer', title: 'Viewer', can: 'Read the boards. The server refuses every change.' },
];

export function Entrance() {
  const queryClient = useQueryClient();
  const enter = useMutation({
    mutationFn: (role: Role) => request('POST', '/demo/session', { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session'] }),
  });

  return (
    <main className="entrance">
      <div className="entrance-intro">
        <p className="wordmark">tenantboard</p>
        <h1>A project board that people and AI assistants share, under the same rules.</h1>
        <p>
          Pick a role to open a workspace of your own. It comes with sample cards, nobody else can
          see it, and it is deleted after two hours.
        </p>
        <p>
          <a href="https://github.com/kaikrmen/tenantboard">Read the source and design notes</a>
        </p>
      </div>

      <div className="drawer">
        <h2>Open a workspace as</h2>
        <ul>
          {entrances.map(({ role, title, can }) => (
            <li key={role}>
              <button type="button" disabled={enter.isPending} onClick={() => enter.mutate(role)}>
                <strong>{enter.isPending && enter.variables === role ? 'Opening' : title}</strong>
                <span>{can}</span>
              </button>
            </li>
          ))}
        </ul>
        {enter.isError && (
          <p className="problem" role="alert">
            {enter.error.message}
          </p>
        )}
        <p className="aside">
          You can switch role later without losing your work. To connect an assistant over MCP,
          enter as admin and create an API key.
        </p>
      </div>
    </main>
  );
}
