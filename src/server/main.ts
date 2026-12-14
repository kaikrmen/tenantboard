import { fileURLToPath } from 'node:url';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { Database, type SqlDriver } from './db/database.js';
import { createPostgresDriver } from './db/postgres.js';

const config = loadConfig(process.env, { local: process.argv.includes('--local') });

async function embeddedDatabase(): Promise<SqlDriver> {
  const { createPgliteDriver } = await import('./db/pglite.js');
  return createPgliteDriver();
}

const db = new Database(
  config.databaseUrl ? createPostgresDriver(config.databaseUrl) : await embeddedDatabase(),
);
await db.assertRestrictedRole();

const app = await buildApp({
  config,
  db,
  webRoot: fileURLToPath(new URL('../../dist/web', import.meta.url)),
  logger: { level: config.local ? 'warn' : 'info' },
});
await app.listen({ host: config.host, port: config.port });
console.log(`tenantboard is listening on http://${config.host}:${config.port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.close();
  });
}
