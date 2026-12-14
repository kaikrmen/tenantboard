import type { FastifyInstance, InjectOptions } from 'fastify';
import type { Board, BoardSummary, Role, SessionInfo } from '../src/shared/contract.js';
import { buildApp } from '../src/server/app.js';
import type { Config } from '../src/server/config.js';
import { Database } from '../src/server/db/database.js';
import { createPgliteDriver } from '../src/server/db/pglite.js';
import { createPostgresDriver } from '../src/server/db/postgres.js';

export const cronSecret = 'test-cron-secret-0123456789';

export const testConfig: Config = {
  local: false,
  host: '127.0.0.1',
  port: 0,
  databaseUrl: undefined,
  cronSecret,
  trustProxy: false,
};

/**
 * TEST_DATABASE_URL points the same tests at a real server, connected as the restricted
 * role. One connection makes every test share it, which would expose a leaked tenant.
 */
export async function openDatabase(): Promise<Database> {
  const url = process.env.TEST_DATABASE_URL;
  const db = new Database(url ? createPostgresDriver(url, 1) : await createPgliteDriver());
  await db.assertRestrictedRole();
  return db;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

let visitors = 0;

/** A signed-in visitor with a private demo workspace and a network address of their own. */
export class Visitor {
  info: SessionInfo | undefined;
  private cookie = '';
  private readonly remoteAddress = `198.51.100.${++visitors}`;

  private constructor(private readonly app: FastifyInstance) {}

  static async signIn(app: FastifyInstance, role: Role): Promise<Visitor> {
    const visitor = new Visitor(app);
    const response = await visitor.request('POST', '/api/demo/session', { role });
    await visitor.useSession(response.headers['set-cookie'] as string);
    return visitor;
  }

  async useSession(setCookie: string): Promise<void> {
    this.cookie = setCookie.split(';')[0]!;
    this.info = (await this.request('GET', '/api/session')).json();
  }

  request(method: Method, url: string, payload?: object, headers: InjectOptions['headers'] = {}) {
    return this.app.inject({
      method,
      url,
      remoteAddress: this.remoteAddress,
      ...(payload && { payload }),
      headers: { cookie: this.cookie, 'x-csrf-token': this.info?.csrfToken ?? '', ...headers },
    });
  }

  async firstBoard(): Promise<Board> {
    const boards = (await this.request('GET', '/api/boards')).json<BoardSummary[]>();
    return (await this.request('GET', `/api/boards/${boards[0]!.id}`)).json<Board>();
  }

  async createKey(scopes: string[]): Promise<string> {
    const response = await this.request('POST', '/api/api-keys', { name: 'Test key', scopes });
    return response.json<{ token: string }>().token;
  }
}

export async function startTestApp(): Promise<{ app: FastifyInstance; db: Database }> {
  const db = await openDatabase();
  return { app: await buildApp({ config: testConfig, db }), db };
}
