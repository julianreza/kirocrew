-- KiroAdmin Supabase Schema + RLS + Seed Data
-- Run once in Supabase Dashboard -> SQL Editor.

-- 1. Tables
create table if not exists public.orders (
  id text primary key,
  customer text not null,
  email text not null,
  service text not null,
  date text not null,
  amount integer not null check (amount > 0),
  status text not null check (status in ('Completed', 'Pending', 'Processing', 'Flagged')),
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id text primary key,
  name text not null,
  email text not null unique,
  plan text not null check (plan in ('Enterprise', 'Growth', 'Starter')),
  spent integer not null default 0 check (spent >= 0),
  joined text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id text primary key,
  title text not null,
  detail text not null,
  time text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_settings (
  id text primary key default 'default',
  workspace_name text not null,
  admin_email text not null,
  order_alerts boolean not null default true,
  weekly_digest boolean not null default true,
  flagged_review boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Expose tables to Supabase Data API roles
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.orders to anon, authenticated;
grant select, insert, update, delete on public.customers to anon, authenticated;
grant select, insert, update, delete on public.activities to anon, authenticated;
grant select, insert, update on public.workspace_settings to anon, authenticated;

-- 3. Enable RLS on every table in exposed public schema
alter table public.orders enable row level security;
alter table public.customers enable row level security;
alter table public.activities enable row level security;
alter table public.workspace_settings enable row level security;

-- ponytail: open dev policies for anon/authenticated until Supabase Auth login is wired.
-- For production: drop these policies and restrict TO authenticated with:
--   using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
--   with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')

drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders
  for select to anon, authenticated using (true);

drop policy if exists "orders_insert" on public.orders;
create policy "orders_insert" on public.orders
  for insert to anon, authenticated with check (true);

drop policy if exists "orders_update" on public.orders;
create policy "orders_update" on public.orders
  for update to anon, authenticated using (true) with check (true);

drop policy if exists "orders_delete" on public.orders;
create policy "orders_delete" on public.orders
  for delete to anon, authenticated using (true);

drop policy if exists "customers_select" on public.customers;
create policy "customers_select" on public.customers
  for select to anon, authenticated using (true);

drop policy if exists "customers_insert" on public.customers;
create policy "customers_insert" on public.customers
  for insert to anon, authenticated with check (true);

drop policy if exists "customers_update" on public.customers;
create policy "customers_update" on public.customers
  for update to anon, authenticated using (true) with check (true);

drop policy if exists "customers_delete" on public.customers;
create policy "customers_delete" on public.customers
  for delete to anon, authenticated using (true);

drop policy if exists "activities_select" on public.activities;
create policy "activities_select" on public.activities
  for select to anon, authenticated using (true);

drop policy if exists "activities_insert" on public.activities;
create policy "activities_insert" on public.activities
  for insert to anon, authenticated with check (true);

drop policy if exists "settings_select" on public.workspace_settings;
create policy "settings_select" on public.workspace_settings
  for select to anon, authenticated using (true);

drop policy if exists "settings_insert" on public.workspace_settings;
create policy "settings_insert" on public.workspace_settings
  for insert to anon, authenticated with check (true);

drop policy if exists "settings_update" on public.workspace_settings;
create policy "settings_update" on public.workspace_settings
  for update to anon, authenticated using (true) with check (true);

-- 4. Seed initial dashboard records (idempotent)
insert into public.orders (id, customer, email, service, date, amount, status) values
  ('ORD-8421', 'Clara Lindqvist', 'clara@nordiccloud.io', 'Enterprise Cluster', 'Nov 28, 2026', 4200, 'Completed'),
  ('ORD-8420', 'Marcus Vance', 'mvance@vergepay.com', 'Dedicated API Gateway', 'Nov 28, 2026', 1850, 'Processing'),
  ('ORD-8419', 'Aiko Takahashi', 'aiko@kurostudio.jp', 'Growth Workspace', 'Nov 27, 2026', 640, 'Completed'),
  ('ORD-8418', 'Devon Brooks', 'devon@fieldops.co', 'Edge Telemetry Pack', 'Nov 27, 2026', 920, 'Pending'),
  ('ORD-8417', 'Soraia Mendes', 'soraia@solaris.pt', 'Enterprise Cluster', 'Nov 26, 2026', 4200, 'Completed'),
  ('ORD-8416', 'Liam O''Connor', 'liam@dublinfintech.ie', 'Compliance Audit Add-on', 'Nov 26, 2026', 1490, 'Flagged'),
  ('ORD-8415', 'Nadia Al-Mansoor', 'nadia@oasisdata.ae', 'Growth Workspace', 'Nov 25, 2026', 640, 'Completed'),
  ('ORD-8414', 'Henrik Solberg', 'henrik@fjordanalytics.no', 'Dedicated API Gateway', 'Nov 25, 2026', 1850, 'Processing')
on conflict (id) do nothing;

insert into public.customers (id, name, email, plan, spent, joined, active) values
  ('CUS-101', 'Clara Lindqvist', 'clara@nordiccloud.io', 'Enterprise', 28400, 'Jan 14, 2026', true),
  ('CUS-102', 'Marcus Vance', 'mvance@vergepay.com', 'Enterprise', 19650, 'Mar 02, 2026', true),
  ('CUS-103', 'Aiko Takahashi', 'aiko@kurostudio.jp', 'Growth', 7680, 'May 19, 2026', true),
  ('CUS-104', 'Devon Brooks', 'devon@fieldops.co', 'Growth', 5420, 'Jul 08, 2026', true),
  ('CUS-105', 'Liam O''Connor', 'liam@dublinfintech.ie', 'Starter', 2190, 'Sep 21, 2026', false),
  ('CUS-106', 'Nadia Al-Mansoor', 'nadia@oasisdata.ae', 'Enterprise', 24900, 'Feb 11, 2026', true)
on conflict (id) do nothing;

insert into public.activities (id, title, detail, time) values
  ('ACT-01', 'Enterprise renewal settled', 'NordicCloud renewed 12-month cluster license ($4,200)', '12m ago'),
  ('ACT-02', 'Order flagged for review', 'ORD-8416 triggered manual billing verification', '44m ago'),
  ('ACT-03', 'API gateway provisioned', 'Dedicated EU-West endpoint deployed for VergePay', '2h ago'),
  ('ACT-04', 'New workspace onboarded', 'KuroStudio added 8 team seats on Growth plan', '5h ago'),
  ('ACT-05', 'Weekly payout completed', '$38,450 transferred to primary settlement account', '1d ago')
on conflict (id) do nothing;

insert into public.workspace_settings (id, workspace_name, admin_email, order_alerts, weekly_digest, flagged_review) values
  ('default', 'KiroCloud Operations', 'admin@kirocloud.io', true, true, true)
on conflict (id) do nothing;
