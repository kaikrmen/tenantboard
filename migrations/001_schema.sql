create table tenants (
  id uuid primary key,
  name text not null check (length(name) between 1 and 80),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index tenants_expires_at on tenants (expires_at) where expires_at is not null;

create table users (
  id uuid not null default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  name text not null,
  role text not null check (role in ('viewer', 'editor', 'admin')),
  primary key (tenant_id, id)
);

create table sessions (
  tenant_id uuid not null,
  token_hash text not null,
  user_id uuid not null,
  expires_at timestamptz not null,
  primary key (tenant_id, token_hash),
  foreign key (tenant_id, user_id) references users (tenant_id, id) on delete cascade
);

create table api_keys (
  id uuid not null default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  name text not null,
  token_hash text not null,
  scopes text[] not null check (scopes <@ array['board:read', 'card:write'] and cardinality(scopes) > 0),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (tenant_id, id),
  unique (tenant_id, token_hash)
);

create table boards (
  id uuid not null default gen_random_uuid(),
  tenant_id uuid not null references tenants (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (tenant_id, id)
);

-- Foreign key checks bypass row-level security. Including tenant_id in the key
-- is what stops a card from pointing at a board that belongs to someone else.
create table cards (
  id uuid not null default gen_random_uuid(),
  tenant_id uuid not null,
  board_id uuid not null,
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  status text not null check (status in ('backlog', 'doing', 'review', 'done')),
  position integer not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant_id, id),
  foreign key (tenant_id, board_id) references boards (tenant_id, id) on delete cascade
);
create index cards_by_board on cards (tenant_id, board_id, created_at, id);

create table audit_log (
  id bigint generated always as identity,
  tenant_id uuid not null references tenants (id) on delete cascade,
  actor text not null,
  action text not null,
  subject_id uuid not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now(),
  primary key (tenant_id, id)
);
