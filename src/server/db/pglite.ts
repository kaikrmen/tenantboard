import { PGlite, types } from '@electric-sql/pglite';
import type { SqlDriver } from './database.js';
import { migrate } from './migrate.js';

/**
 * An in-memory PostgreSQL for the quick start and the tests. It runs the same migrations
 * as a real server, then drops to the application role, so policies and grants apply.
 */
export async function createPgliteDriver(): Promise<SqlDriver> {
  const pglite = await PGlite.create({
    parsers: { [types.TIMESTAMPTZ]: (value) => new Date(value).toISOString() },
  });
  await migrate({
    exec: (sql) => pglite.exec(sql),
    appliedNames: async (sql) =>
      (await pglite.query<{ name: string }>(sql)).rows.map((row) => row.name),
  });
  await pglite.exec('set role tenantboard_app');

  return {
    transaction: (work) =>
      pglite.transaction((tx) =>
        work({
          query: async <Row>(sql: string, params?: unknown[]) =>
            (await tx.query<Row>(sql, params)).rows,
        }),
      ),
    close: () => pglite.close(),
  };
}
