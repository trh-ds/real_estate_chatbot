-- Nxtvision demo schema — run once in the Supabase SQL editor.
-- Adds tables, RLS for per-broker isolation, profiles for RBAC, realtime.

create extension if not exists pgcrypto;

-- ---------- RBAC: profiles linked to auth.users ----------
create table if not exists profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  role         text not null check (role in ('admin','broker')),
  agency_slug  text,                              -- null for admins
  created_at   timestamptz not null default now()
);

-- ---------- leads ----------
create table if not exists leads (
  id                     uuid primary key default gen_random_uuid(),
  agency_slug            text not null,
  name                   text,
  phone                  text,
  budget_min             numeric,
  budget_max             numeric,
  area                   text,
  buy_or_rent            text check (buy_or_rent in ('buy','rent')),
  timeline               text,
  financing_status       text,
  urgency                text not null default 'cold' check (urgency in ('cold','warm','hot')),
  wants_viewing          boolean not null default false,
  preferred_viewing_time text,
  ai_summary             text,
  suggested_follow_up    text,
  transcript             jsonb not null default '[]'::jsonb,
  status                 text not null default 'new' check (status in ('new','qualified','disqualified')),
  disqualify_reason      text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index if not exists leads_agency_idx      on leads (agency_slug);
create index if not exists leads_status_idx      on leads (status);
create index if not exists leads_urgency_idx     on leads (urgency);
create index if not exists leads_created_idx_desc on leads (created_at desc);

-- ---------- calendar_events ----------
-- ponytail: starts_at/ends_at instead of start/end (reserved in PG)
create table if not exists calendar_events (
  id           uuid primary key default gen_random_uuid(),
  lead_id      uuid references leads(id) on delete cascade,
  agency_slug  text not null,
  title        text not null,
  starts_at    timestamptz not null,
  ends_at      timestamptz not null,
  status       text not null default 'proposed' check (status in ('proposed','confirmed')),
  created_at   timestamptz not null default now()
);
create index if not exists events_agency_idx on calendar_events (agency_slug);
create index if not exists events_lead_idx  on calendar_events (lead_id);

-- ---------- Row-Level Security ----------
alter table leads          enable row level security;
alter table calendar_events enable row level security;

-- leads: brokers see only their agency; admins see all
create policy "broker+admin read leads"
  on leads for select using (
    agency_slug = (select agency_slug from profiles where user_id = auth.uid())
    or (select role from profiles where user_id = auth.uid()) = 'admin'
  );

-- calendar_events: same scoping
create policy "broker+admin read events"
  on calendar_events for select using (
    agency_slug = (select agency_slug from profiles where user_id = auth.uid())
    or (select role from profiles where user_id = auth.uid()) = 'admin'
  );

-- No INSERT/UPDATE/DELETE policies: route handlers write via service_role key
-- (RLS bypassed). Public chat writes are server-side only.

-- ---------- Realtime ----------
do $$ begin
  alter publication supabase_realtime add table leads;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table calendar_events;
exception when duplicate_object then null; end $$;

-- ---------- Helper: auto-create profile on signup ----------
-- Wire this trigger so adding a new auth user just needs an UPSERT into
-- profiles with their role/agency_slug.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, role, agency_slug)
  values (new.id, new.email, 'broker', null)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();