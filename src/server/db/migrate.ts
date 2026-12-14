import { readdir, readFile } from 'node:fs/promises';

const directory = new URL('../../../migrations/', import.meta.url);

export interface MigrationSession {
  exec(sql: string): Promise<unknown>;
  appliedNames(sql: string): Promise<string[]>;
}

/** Applies the pending files of migrations/ in name order, all in one transaction. */
export async function migrate(session: MigrationSession): Promise<string[]> {
  const files = (await readdir(directory)).filter((name) => /^\d{3}_\w+\.sql$/.test(name)).sort();

  await session.exec('begin');
  try {
    await session.exec(`
      select pg_advisory_xact_lock(7120926);
      create table if not exists schema_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
      );`);
    const applied = new Set(await session.appliedNames('select name from schema_migrations'));
    const pending = files.filter((name) => !applied.has(name));
    for (const name of pending) {
      await session.exec(await readFile(new URL(name, directory), 'utf8'));
      await session.exec(`insert into schema_migrations (name) values ('${name}')`);
    }
    await session.exec('commit');
    return pending;
  } catch (error) {
    await session.exec('rollback');
    throw error;
  }
}
