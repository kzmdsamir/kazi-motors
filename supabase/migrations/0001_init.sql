-- KZ MOTORS — Supabase migration 0001
-- Core schema: RBAC (profiles / roles / permissions), showrooms,
-- vehicles, favorites, inquiries, notifications, reports, audit logs,
-- homepage content, sheet-sync provenance.
--
-- STATUS: PREPARED ONLY — DO NOT RUN until the Supabase project exists.
-- The parent agent is creating the project (Dec 2026) via the browser.
-- Apply with:  supabase db push   (or paste into the SQL editor in order
-- 0001 -> 0002 -> 0003). No credentials are stored in this repo.
-- Source: master prompt §9 (roles, tables) + the live sheet-synced data
-- model in src/data/*.json / src/lib/types.ts.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- RBAC: roles / permissions / role_permissions
-- The 8 roles from master prompt §9. `profiles.role` is the operative
-- role for RLS; `roles`/`permissions`/`role_permissions` are the
-- admin-manageable catalogue of what each role may do.
-- ---------------------------------------------------------------------------
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

insert into public.roles (name, description) values
  ('Guest', 'Browse cars, showrooms and auctions. No account.'),
  ('Buyer', 'Watchlist, bid history, inquiry history, notifications.'),
  ('Individual Seller', 'List own cars, manage own listings.'),
  ('Showroom Owner', 'Manage own showroom, inventory, staff and auctions.'),
  ('Showroom Staff', 'Day-to-day work inside one assigned showroom.'),
  ('Moderator', 'Review and moderate vehicles, showrooms and reports.'),
  ('Administrator', 'Full marketplace operations except super-admin-only settings.'),
  ('Super Administrator', 'Full access including roles, audit log and project settings.')
on conflict (name) do nothing;

insert into public.permissions (name, description) values
  ('vehicles.create', 'List a vehicle for sale'),
  ('vehicles.moderate', 'Approve / reject / feature / remove any vehicle'),
  ('showrooms.manage', 'Edit own showroom profile and inventory'),
  ('showrooms.moderate', 'Approve / reject / verify / suspend any showroom'),
  ('auctions.create', 'Create and schedule auctions'),
  ('auctions.moderate', 'Approve / reject auction requests, finalise results'),
  ('bids.place', 'Place bids on live auctions'),
  ('users.manage', 'Assign roles, suspend / unsuspend accounts'),
  ('reports.resolve', 'Review and resolve user reports'),
  ('homepage.curate', 'Curate trending, featured showrooms and banners'),
  ('sync.run', 'Run and inspect Google Sheet syncs'),
  ('audit.read', 'Read the immutable audit log')
on conflict (name) do nothing;

-- Role -> permission grants (seed; an admin can change these later).
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r, public.permissions p
where (r.name = 'Buyer' and p.name in ('bids.place'))
   or (r.name = 'Individual Seller' and p.name in ('vehicles.create', 'bids.place'))
   or (r.name = 'Showroom Owner' and p.name in ('vehicles.create', 'showrooms.manage', 'auctions.create', 'bids.place'))
   or (r.name = 'Showroom Staff' and p.name in ('vehicles.create', 'showrooms.manage'))
   or (r.name = 'Moderator' and p.name in ('vehicles.moderate', 'showrooms.moderate', 'reports.resolve', 'auctions.moderate'))
   or (r.name = 'Administrator' and p.name in ('vehicles.moderate', 'showrooms.moderate', 'auctions.create', 'auctions.moderate', 'reports.resolve', 'homepage.curate', 'sync.run', 'audit.read'))
   or (r.name = 'Super Administrator' and p.name in ('vehicles.create', 'vehicles.moderate', 'showrooms.manage', 'showrooms.moderate', 'auctions.create', 'auctions.moderate', 'bids.place', 'users.manage', 'reports.resolve', 'homepage.curate', 'sync.run', 'audit.read'))
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Role enum — the 8 roles from master prompt §9, as a column type.
-- `roles` above stays as the admin-manageable catalogue; `profiles.role`
-- is the operative enum value RLS policies check.
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum (
    'Guest', 'Buyer', 'Individual Seller', 'Showroom Owner',
    'Showroom Staff', 'Moderator', 'Administrator', 'Super Administrator'
  );
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- profiles — one row per Supabase Auth user.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'Buyer',
  display_name text,
  phone text,
  avatar_url text,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Auto-create a profile row when a user signs up (Supabase Auth).
-- New users start as Buyer; an admin promotes them (see
-- docs/supabase-setup-2026-12-02.md for the first-admin steps).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    'Buyer',
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at fresh on profiles / showrooms / vehicles / auctions.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
-- (showrooms / vehicles updated_at triggers live right after their
-- tables are created below — a trigger needs its table to exist.)

-- ---------------------------------------------------------------------------
-- showrooms (+ members + documents)
-- ---------------------------------------------------------------------------
create table if not exists public.showrooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sector text not null default 'Sector not stated',
  address text not null,
  type text not null default 'Car Showroom',
  phone text,
  rating_value numeric(2, 1),
  rating_count integer,
  hours text,
  source text,
  notes text,
  status text not null default 'pending' check (status in ('pending', 'listed', 'verified', 'suspended')),
  -- Sheet provenance (never rendered publicly; IDs stay out of the UI).
  source_spreadsheet_id text,
  source_row_hash text,
  last_synced_at timestamptz,
  manual_override_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists showrooms_sector_idx on public.showrooms (sector);
create index if not exists showrooms_status_idx on public.showrooms (status);
drop trigger if exists showrooms_updated_at on public.showrooms;
create trigger showrooms_updated_at before update on public.showrooms
  for each row execute function public.set_updated_at();

create table if not exists public.showroom_members (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  member_role text not null default 'staff' check (member_role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  unique (showroom_id, profile_id)
);

create table if not exists public.showroom_documents (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  kind text not null, -- e.g. 'trade_licence', 'tin', 'verification_photo'
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- vehicles (+ images + documents)
-- Mirrors the sheet-synced JSON (src/lib/types.ts Vehicle) plus workflow.
-- Floor prices are NEVER stored here: they are kz's private walk-away
-- figures and stay in the Google Sheet only.
-- ---------------------------------------------------------------------------
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  external_id text unique, -- e.g. 'SUC-001' from the Car Sales MVP sheet
  slug text not null unique,
  showroom_id uuid references public.showrooms (id) on delete set null, -- null = KZ Motors house stock
  owner_id uuid references public.profiles (id),
  make text not null,
  model text not null,
  year integer not null,
  reg_year integer,
  reg_no text,
  colour text,
  asking_price integer, -- BDT; null = Price on Request
  mileage_km integer, -- null = Not stated, never invented
  engine_cc integer,
  fuel text, -- Octane | Hybrid | Petrol | Diesel | CNG | Electric
  fuel_detail text,
  papers text,
  tax_token_expired boolean not null default false,
  fitness_valid_to text,
  condition text not null default 'Used' check (condition in ('Reconditioned', 'Used', 'Brand New')),
  transmission text, -- null = Not stated
  body_type text,
  location text,
  highlights text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'rejected', 'reserved', 'sold', 'archived')),
  listed_date date,
  source_spreadsheet_id text,
  source_row_hash text,
  last_synced_at timestamptz,
  manual_override_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vehicles_status_idx on public.vehicles (status);
create index if not exists vehicles_showroom_idx on public.vehicles (showroom_id);
create index if not exists vehicles_slug_idx on public.vehicles (slug);
drop trigger if exists vehicles_updated_at on public.vehicles;
create trigger vehicles_updated_at before update on public.vehicles
  for each row execute function public.set_updated_at();

create table if not exists public.vehicle_images (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  storage_path text not null,
  view text not null, -- verified contents, e.g. 'Exterior front', never a filename
  category text not null default 'exterior' check (category in ('exterior', 'interior', 'engine', 'papers')),
  sort_order integer not null default 0,
  width integer,
  height integer,
  created_at timestamptz not null default now()
);
create index if not exists vehicle_images_vehicle_idx on public.vehicle_images (vehicle_id, sort_order);

create table if not exists public.vehicle_documents (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  kind text not null, -- e.g. 'fitness', 'tax_token', 'auction_sheet'
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- favorites (watchlist), inquiries, notifications, reports
-- ---------------------------------------------------------------------------
create table if not exists public.favorites (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, vehicle_id)
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete set null,
  vehicle_id uuid references public.vehicles (id) on delete set null,
  showroom_id uuid references public.showrooms (id) on delete set null,
  kind text not null default 'vehicle' check (kind in ('vehicle', 'part', 'showroom', 'auction', 'general')),
  message text not null,
  contact_channel text not null default 'whatsapp',
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists inquiries_status_idx on public.inquiries (status);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_profile_idx on public.notifications (profile_id, read_at);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null check (target_type in ('vehicle', 'showroom', 'auction', 'user', 'comment')),
  target_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- audit_logs — immutable (no UPDATE/DELETE policy is granted in 0003).
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id),
  actor_role text,
  action text not null,
  target_type text,
  target_id uuid,
  metadata_diff jsonb not null default '{}'::jsonb,
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_id, created_at);
create index if not exists audit_logs_target_idx on public.audit_logs (target_type, target_id);

-- ---------------------------------------------------------------------------
-- homepage_content — admin curation (trending overrides, featured, banners)
-- ---------------------------------------------------------------------------
create table if not exists public.homepage_content (
  id uuid primary key default gen_random_uuid(),
  slot text not null unique, -- 'trending', 'featured_showrooms', 'banner', 'auction_highlight'
  title text,
  body text,
  vehicle_ids uuid[] not null default '{}',
  showroom_ids uuid[] not null default '{}',
  active boolean not null default true,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- sheet_sync_runs / sheet_sync_records — sync provenance (master prompt §3).
-- ---------------------------------------------------------------------------
create table if not exists public.sheet_sync_runs (
  id uuid primary key default gen_random_uuid(),
  source_label text not null, -- 'Uttara showrooms sheet' / 'Car Sales MVP sheet'
  source_spreadsheet_id text not null,
  range text not null,
  status text not null default 'running' check (status in ('running', 'ok', 'failed')),
  rows_fetched integer not null default 0,
  rows_written integer not null default 0,
  rows_skipped integer not null default 0,
  overrides_applied integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.sheet_sync_records (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.sheet_sync_runs (id) on delete cascade,
  source_spreadsheet_id text not null,
  source_row_key text not null, -- stable external key: spreadsheet + sheet + row key
  target_type text not null check (target_type in ('showroom', 'vehicle')),
  target_id uuid,
  source_row_hash text not null,
  action text not null check (action in ('created', 'updated', 'skipped', 'locked')),
  created_at timestamptz not null default now(),
  unique (source_spreadsheet_id, source_row_key)
);
