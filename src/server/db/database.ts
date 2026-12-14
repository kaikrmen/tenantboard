export interface Tx {
  query<Row>(sql: string, params?: unknown[]): Promise<Row[]>;
}

/** Implemented by PostgreSQL (postgres.ts) and by the embedded PGlite (pglite.ts). */
export interface SqlDriver {
  transaction<Result>(work: (tx: Tx) => Promise<Result>): Promise<Result>;
  close(): Promise<void>;
}

export class Database {
  constructor(private readonly driver: SqlDriver) {}

  /**
   * The only way to reach tenant data. The third argument of set_config makes it the
   * same as SET LOCAL: the value ends with the transaction, so a pooled connection
   * never carries one tenant into the next request.
   */
  withTenant<Result>(tenantId: string, work: (tx: Tx) => Promise<Result>): Promise<Result> {
    return this.driver.transaction(async (tx) => {
      await tx.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
      return work(tx);
    });
  }

  withoutTenant<Result>(work: (tx: Tx) => Promise<Result>): Promise<Result> {
    return this.driver.transaction(work);
  }

  /** Refuses to serve if the connected role could ignore row-level security. */
  async assertRestrictedRole(): Promise<void> {
    const [role] = await this.withoutTenant((tx) =>
      tx.query<{ name: string; unsafe: boolean }>(
        `select r.rolname as name,
                r.rolsuper or r.rolbypassrls or exists (
                  select from pg_tables t
                  where t.schemaname = 'public' and pg_has_role(r.oid, t.tableowner, 'usage')
                ) as unsafe
         from pg_roles r where r.rolname = current_user`,
      ),
    );
    if (!role || role.unsafe) {
      throw new Error(
        `Refusing to start: database role "${role?.name}" can bypass row-level security. ` +
          'Connect as tenantboard_app.',
      );
    }
  }

  close(): Promise<void> {
    return this.driver.close();
  }
}
