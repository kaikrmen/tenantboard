import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import type { SqlDriver, Tx } from './database.js';

// Timestamps travel as ISO text, the same as in the JSON contract.
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, (value) => new Date(value).toISOString());

/**
 * Works behind a transaction-mode pooler: every statement runs inside an explicit
 * transaction, and pg only uses named prepared statements when asked to.
 */
export function createPostgresDriver(connectionString: string, maxConnections = 5): SqlDriver {
  const pool = new pg.Pool({
    connectionString,
    max: maxConnections,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
  });
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message));
  // Closes idle connections before Vercel suspends the instance. Does nothing elsewhere.
  attachDatabasePool(pool);

  return {
    async transaction(work) {
      const client = await pool.connect();
      const tx: Tx = {
        query: async <Row>(sql: string, params?: unknown[]) =>
          (await client.query(sql, params)).rows as Row[],
      };
      let broken = false;
      try {
        await client.query('begin');
        const result = await work(tx);
        await client.query('commit');
        return result;
      } catch (error) {
        await client.query('rollback').catch(() => {
          broken = true;
        });
        throw error;
      } finally {
        client.release(broken);
      }
    },
    close: () => pool.end(),
  };
}
