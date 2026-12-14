import pg from 'pg';
import { migrate } from './migrate.js';

/**
 * Explicit deployment step. Connects as the schema owner, applies pending migrations and
 * gives the restricted application role its password. The running app never sees this URL.
 */
const { MIGRATION_DATABASE_URL, APP_DB_PASSWORD } = process.env;
if (!MIGRATION_DATABASE_URL || !APP_DB_PASSWORD || APP_DB_PASSWORD.length < 16) {
  console.error('Set MIGRATION_DATABASE_URL and APP_DB_PASSWORD (16 characters or more).');
  process.exit(1);
}

const client = new pg.Client({ connectionString: MIGRATION_DATABASE_URL });
await client.connect();
try {
  const applied = await migrate({
    exec: (sql) => client.query(sql),
    appliedNames: async (sql) =>
      (await client.query<{ name: string }>(sql)).rows.map((row) => row.name),
  });
  const password = client.escapeLiteral(APP_DB_PASSWORD);
  await client.query(`alter role tenantboard_app login password ${password}`);
  console.log(applied.length > 0 ? `Applied: ${applied.join(', ')}` : 'Schema is up to date.');
} finally {
  await client.end();
}
