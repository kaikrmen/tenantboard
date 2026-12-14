-- The application connects as this role. It owns nothing, so row-level security
-- always applies to it. Roles belong to the whole cluster, hence the check.
do $$
begin
  if not exists (select from pg_roles where rolname = 'tenantboard_app') then
    create role tenantboard_app nologin;
  end if;
end $$;

grant usage on schema public to tenantboard_app;

-- NULL when no tenant is set, and "tenant_id = NULL" is never true: deny by default.
-- PostgreSQL leaves an empty string behind after SET LOCAL ends, hence nullif.
create function current_tenant_id() returns uuid
language sql stable
as $$ select nullif(current_setting('app.tenant_id', true), '')::uuid $$;

alter table tenants enable row level security;
alter table users enable row level security;
alter table sessions enable row level security;
alter table api_keys enable row level security;
alter table boards enable row level security;
alter table cards enable row level security;
alter table audit_log enable row level security;

create policy tenant_isolation on tenants to tenantboard_app
  using (id = current_tenant_id()) with check (id = current_tenant_id());
create policy tenant_isolation on users to tenantboard_app
  using (tenant_id = current_tenant_id()) with check (tenant_id = current_tenant_id());
create policy tenant_isolation on sessions to tenantboard_app
  using (tenant_id = current_tenant_id()) with check (tenant_id = current_tenant_id());
create policy tenant_isolation on api_keys to tenantboard_app
  using (tenant_id = current_tenant_id()) with check (tenant_id = current_tenant_id());
create policy tenant_isolation on boards to tenantboard_app
  using (tenant_id = current_tenant_id()) with check (tenant_id = current_tenant_id());
create policy tenant_isolation on cards to tenantboard_app
  using (tenant_id = current_tenant_id()) with check (tenant_id = current_tenant_id());
create policy tenant_isolation on audit_log to tenantboard_app
  using (tenant_id = current_tenant_id()) with check (tenant_id = current_tenant_id());

-- Grants list only what the services need. The audit log is append-only.
grant select, insert on tenants, users, boards, audit_log to tenantboard_app;
grant select, insert, delete on sessions to tenantboard_app;
grant select, insert, update (revoked_at) on api_keys to tenantboard_app;
grant select, insert, delete,
  update (title, description, status, position, version, updated_at)
  on cards to tenantboard_app;

-- Demo housekeeping is the only work that crosses tenants. These two functions run
-- with the owner's rights and expose a count and a deletion of expired tenants only.
create function count_live_demo_tenants() returns integer
language sql stable security definer set search_path = pg_catalog, public, pg_temp
as $$ select count(*)::integer from public.tenants where expires_at > now() $$;

create function purge_expired_tenants(batch_size integer) returns integer
language sql security definer set search_path = pg_catalog, public, pg_temp
as $$
  with purged as (
    delete from public.tenants
    where id in (
      select id from public.tenants where expires_at <= now()
      order by expires_at limit batch_size for update skip locked
    )
    returning 1
  )
  select count(*)::integer from purged
$$;

revoke execute on function count_live_demo_tenants(), purge_expired_tenants(integer) from public;
grant execute on function count_live_demo_tenants(), purge_expired_tenants(integer) to tenantboard_app;
