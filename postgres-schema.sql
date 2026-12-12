create extension if not exists pgcrypto;
create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  display_name text not null default '',
  avatar_url text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  password_hash text,
  provider text not null default 'email' check (provider in ('email','google')),
  role text not null default 'user' check (role in ('user','admin','superadmin')),
  email_verified_at timestamptz,
  verification_hash text,
  verification_expires timestamptz,
  recovery_hash text,
  recovery_expires timestamptz,
  created_at timestamptz not null default now()
);
alter table app_users add column if not exists recovery_hash text;
alter table app_users add column if not exists recovery_expires timestamptz;
alter table app_users add column if not exists avatar_url text not null default '';
alter table app_users add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table app_users add column if not exists email_verified_at timestamptz;
alter table app_users add column if not exists verification_hash text;
alter table app_users add column if not exists verification_expires timestamptz;
create table if not exists app_sessions (
  token_hash text primary key,
  user_id uuid not null references app_users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists app_sessions_expiry on app_sessions(expires_at);
create table if not exists app_branding (
  singleton boolean primary key default true check (singleton),
  logo_data text not null default '',
  gradient_start text not null default '#102d50',
  gradient_end text not null default '#2d6eae',
  updated_at timestamptz not null default now()
);
insert into app_branding(singleton) values(true) on conflict(singleton) do nothing;
create table if not exists softbooks_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references app_users(id) on delete cascade,
  kind text not null check (kind in ('invoice','bill')),
  party text not null check (char_length(trim(party)) between 1 and 160),
  reference text not null check (char_length(trim(reference)) between 1 and 80),
  amount_cents bigint not null check (amount_cents between 1 and 99999999999),
  currency text not null check (currency in ('USD','LRD','EUR','GBP','NGN','KES')),
  issue_date date not null,
  due_date date not null check (due_date >= issue_date),
  status text not null default 'open' check (status in ('open','paid')),
  paid_at timestamptz,
  memo text not null default '' check (char_length(memo) <= 1000),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(owner_id,kind,reference),
  check ((status='open' and paid_at is null) or (status='paid' and paid_at is not null))
);
create index if not exists softbooks_records_owner_created on softbooks_records(owner_id,created_at desc);
create table if not exists accounting_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references app_users(id) on delete cascade,
  kind text not null check (kind in ('customer','vendor','account','journal','company')),
  party text not null check (char_length(trim(party)) between 1 and 160),
  reference text not null check (char_length(trim(reference)) between 1 and 80),
  amount_cents bigint not null default 0 check (amount_cents between 0 and 99999999999),
  currency text not null check (currency in ('USD','LRD','EUR','GBP','NGN','KES')),
  issue_date date not null default current_date,
  due_date date not null default current_date check (due_date >= issue_date),
  status text not null default 'paid' check (status='paid'),
  paid_at timestamptz not null default now(),
  memo text not null default '' check (char_length(memo) <= 1000),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(owner_id,kind,reference)
);
create index if not exists accounting_records_owner_created on accounting_records(owner_id,created_at desc);
create or replace function notify_softbooks_change() returns trigger language plpgsql as $$
declare who uuid; item jsonb;
begin
  if tg_op='DELETE' then item:=to_jsonb(old); else item:=to_jsonb(new); end if;
  if tg_table_name='app_users' then
    who:=(item->>'id')::uuid;
    item:=jsonb_build_object('user_id',item->'id','email',item->'email','display_name',item->'display_name','role',item->'role','created_at',item->'created_at');
  elsif tg_table_name='app_branding' then
    who:=null;
  else
    who:=coalesce((item->>'owner_id')::uuid,(to_jsonb(old)->>'owner_id')::uuid);
  end if;
  perform pg_notify('softbooks_changes', json_build_object('schema',case when tg_table_name='accounting_records' then 'accounting' else 'public' end,'table',case when tg_table_name='accounting_records' then 'records' when tg_table_name='app_users' then 'account_profiles' when tg_table_name='app_branding' then 'system_branding' else tg_table_name end,'owner_id',who,'record',case when tg_op='DELETE' then null else item end)::text);
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
drop trigger if exists softbooks_records_notify on softbooks_records;
create trigger softbooks_records_notify after insert or update or delete on softbooks_records for each row execute function notify_softbooks_change();
drop trigger if exists accounting_records_notify on accounting_records;
create trigger accounting_records_notify after insert or update or delete on accounting_records for each row execute function notify_softbooks_change();
drop trigger if exists account_profiles_notify on app_users;
create trigger account_profiles_notify after insert or update on app_users for each row execute function notify_softbooks_change();
drop trigger if exists app_branding_notify on app_branding;
create trigger app_branding_notify after update on app_branding for each row execute function notify_softbooks_change();
