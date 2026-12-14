# 1. PostgreSQL row-level security is the tenant boundary

Status: accepted

## Context

All workspaces share one set of tables. The usual approach adds `where tenant_id = ?` to every query. That works until one query forgets it, and then one customer reads the data of another. Tests rarely catch it, because the query still returns plausible rows.

The app also has to run behind a connection pooler in transaction mode, where two requests from different tenants can use the same database connection one after the other.

## Decision

- Every tenant table has a policy that compares `tenant_id` with the setting `app.tenant_id`. With no setting, the comparison is `NULL` and no row matches.
- The app connects as `tenantboard_app`, a role that owns nothing and cannot skip policies. It checks this at startup and exits if the role is a superuser, has `BYPASSRLS`, or is a member of a table owner.
- `Database.withTenant` is the only way to reach tenant data. It opens a transaction and runs `set_config('app.tenant_id', ..., true)`, which is `SET LOCAL`. The setting ends with the transaction.
- Foreign keys include `tenant_id`. PostgreSQL checks foreign keys without applying policies, so a key on `board_id` alone would let a card point at a board in another workspace.
- Session tokens and API keys contain the tenant id in clear text: `kind.tenant.secret`. The server can set the tenant before it looks the token up, so authentication needs no query that crosses tenants. The id is only a claim. The hash of the whole token is what proves it.

## Consequences

- Service queries do not repeat the tenant filter. A query that forgets about tenants returns less, not more.
- Every operation needs a transaction, even a single read. That costs two extra round trips to the database.
- Work that really crosses tenants has to be explicit. There are two `SECURITY DEFINER` functions: one counts live demo workspaces and one deletes expired workspaces.
- The owner role still bypasses the policies. It is used for migrations only, and its address is never given to the running app.
