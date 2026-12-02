-- KZ MOTORS — Supabase migration 0003
-- Row-Level Security for the 8 roles (master prompt §9) + Realtime.
--
-- STATUS: PREPARED ONLY — apply after 0001 and 0002, in the Supabase
-- SQL editor (see supabase/README.md for the exact run order).
--
-- Role model:
--   Guest               — no account (anon key): public reads only.
--   Buyer               — authenticated: favorites, bids, inquiries.
--   Individual Seller   — own vehicles.
--   Showroom Owner      — own showroom + its inventory, staff, auctions.
--   Showroom Staff      — day-to-day work inside one assigned showroom.
--   Moderator           — review vehicles, showrooms, reports, comments.
--   Administrator       — full marketplace operations.
--   Super Administrator — everything, including roles and audit log.
--
-- Notes:
-- * Bids are written ONLY through public.place_bid (0002, SECURITY
--   DEFINER) — there is deliberately no direct INSERT policy on bids,
--   so a client can never bypass the atomic validation.
-- * auction_winners / audit_logs are written only by SECURITY DEFINER
--   functions or the service role — no direct-write policy exists.
-- * sheet_sync_* tables are written by the operator sync job with the
--   service-role key (bypasses RLS); admins can read them.

-- ---------------------------------------------------------------------------
-- Helpers (SECURITY DEFINER so policies can read the caller's profile
-- without recursing into profiles' own RLS).
-- ---------------------------------------------------------------------------
create or replace function public.current_role()
returns public.app_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.has_role(r public.app_role)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = r)
$$;

create or replace function public.has_any_role(r public.app_role[])
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any (r))
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.has_any_role(array['Administrator', 'Super Administrator']::public.app_role[])
$$;

create or replace function public.is_showroom_member(p_showroom_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.showroom_members m
    where m.showroom_id = p_showroom_id and m.profile_id = auth.uid()
  )
$$;

create or replace function public.is_showroom_owner(p_showroom_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.showroom_members m
    where m.showroom_id = p_showroom_id and m.profile_id = auth.uid()
      and m.member_role = 'owner'
  )
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on every table.
-- ---------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.showrooms enable row level security;
alter table public.showroom_members enable row level security;
alter table public.showroom_documents enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_images enable row level security;
alter table public.vehicle_documents enable row level security;
alter table public.auctions enable row level security;
alter table public.bids enable row level security;
alter table public.auction_events enable row level security;
alter table public.auction_winners enable row level security;
alter table public.auction_comments enable row level security;
alter table public.favorites enable row level security;
alter table public.inquiries enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;
alter table public.homepage_content enable row level security;
alter table public.sheet_sync_runs enable row level security;
alter table public.sheet_sync_records enable row level security;

-- ---------------------------------------------------------------------------
-- RBAC catalogue: readable by anyone authenticated; writable by Super Admin.
-- ---------------------------------------------------------------------------
create policy "roles readable" on public.roles
  for select using (auth.uid() is not null);
create policy "roles writable by super admin" on public.roles
  for all using (public.has_role('Super Administrator'));

create policy "permissions readable" on public.permissions
  for select using (auth.uid() is not null);
create policy "permissions writable by super admin" on public.permissions
  for all using (public.has_role('Super Administrator'));

create policy "role_permissions readable" on public.role_permissions
  for select using (auth.uid() is not null);
create policy "role_permissions writable by super admin" on public.role_permissions
  for all using (public.has_role('Super Administrator'));

-- ---------------------------------------------------------------------------
-- profiles: own row readable/writable; admins read all; role changes are
-- Super Admin only (enforced here — a user cannot promote themself).
-- ---------------------------------------------------------------------------
create policy "profiles own read" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles own update (not role)" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_role());
create policy "profiles role change by super admin" on public.profiles
  for update using (public.has_role('Super Administrator'));
create policy "profiles insert own" on public.profiles
  for insert with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- showrooms: public read of listed/verified; members + admins manage.
-- ---------------------------------------------------------------------------
create policy "showrooms public read" on public.showrooms
  for select using (status in ('listed', 'verified'));
create policy "showrooms member/admin read" on public.showrooms
  for select using (public.is_showroom_member(id) or public.is_admin());
create policy "showrooms insert by sellers/owners/admins" on public.showrooms
  for insert with check (public.has_any_role(array['Individual Seller', 'Showroom Owner', 'Administrator', 'Super Administrator']::public.app_role[]));
create policy "showrooms update by owner/admin" on public.showrooms
  for update using (public.is_showroom_owner(id) or public.is_admin());
create policy "showrooms delete by admin" on public.showrooms
  for delete using (public.is_admin());

create policy "showroom_members read" on public.showroom_members
  for select using (profile_id = auth.uid() or public.is_showroom_member(showroom_id) or public.is_admin());
create policy "showroom_members manage by owner/admin" on public.showroom_members
  for all using (public.is_showroom_owner(showroom_id) or public.is_admin());

create policy "showroom_documents read" on public.showroom_documents
  for select using (public.is_showroom_member(showroom_id) or public.is_admin());
create policy "showroom_documents insert by member" on public.showroom_documents
  for insert with check (public.is_showroom_member(showroom_id) or public.is_admin());
create policy "showroom_documents update by admin" on public.showroom_documents
  for update using (public.is_admin());

-- ---------------------------------------------------------------------------
-- vehicles: public read of published; owners/moderators/admins manage.
-- ---------------------------------------------------------------------------
create policy "vehicles public read" on public.vehicles
  for select using (status = 'published');
create policy "vehicles owner read" on public.vehicles
  for select using (owner_id = auth.uid() or public.is_admin() or (showroom_id is not null and public.is_showroom_member(showroom_id)));
create policy "vehicles insert by sellers/owners/staff/admins" on public.vehicles
  for insert with check (public.has_any_role(array['Individual Seller', 'Showroom Owner', 'Showroom Staff', 'Administrator', 'Super Administrator']::public.app_role[]));
create policy "vehicles update by owner/member/moderator/admin" on public.vehicles
  for update using (
    owner_id = auth.uid()
    or (showroom_id is not null and public.is_showroom_member(showroom_id))
    or public.has_any_role(array['Moderator', 'Administrator', 'Super Administrator']::public.app_role[])
  );
create policy "vehicles delete by admin" on public.vehicles
  for delete using (public.is_admin());

-- Vehicle images/documents follow the vehicle's visibility.
create policy "vehicle_images public read" on public.vehicle_images
  for select using (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.status = 'published'));
create policy "vehicle_images owner read" on public.vehicle_images
  for select using (exists (select 1 from public.vehicles v where v.id = vehicle_id and (v.owner_id = auth.uid() or public.is_admin())));
create policy "vehicle_images write by owner/admin" on public.vehicle_images
  for all using (exists (select 1 from public.vehicles v where v.id = vehicle_id and (v.owner_id = auth.uid() or (v.showroom_id is not null and public.is_showroom_member(v.showroom_id)) or public.is_admin())));

create policy "vehicle_documents member read" on public.vehicle_documents
  for select using (exists (select 1 from public.vehicles v where v.id = vehicle_id and (v.owner_id = auth.uid() or (v.showroom_id is not null and public.is_showroom_member(v.showroom_id)) or public.is_admin())));
create policy "vehicle_documents write by owner/admin" on public.vehicle_documents
  for all using (exists (select 1 from public.vehicles v where v.id = vehicle_id and (v.owner_id = auth.uid() or (v.showroom_id is not null and public.is_showroom_member(v.showroom_id)) or public.is_admin())));

-- ---------------------------------------------------------------------------
-- auctions: public read of non-draft; owners/admins manage.
-- NO bidding UI exists yet — these policies are foundations only.
-- ---------------------------------------------------------------------------
create policy "auctions public read" on public.auctions
  for select using (status <> 'draft');
create policy "auctions owner read" on public.auctions
  for select using (created_by = auth.uid() or (showroom_id is not null and public.is_showroom_member(showroom_id)) or public.is_admin());
create policy "auctions insert by owners/admins" on public.auctions
  for insert with check (public.has_any_role(array['Showroom Owner', 'Administrator', 'Super Administrator']::public.app_role[]));
create policy "auctions update by owner/admin" on public.auctions
  for update using ((showroom_id is not null and public.is_showroom_owner(showroom_id)) or created_by = auth.uid() or public.is_admin());
create policy "auctions delete by admin" on public.auctions
  for delete using (public.is_admin());

-- Bids: public read on live/finished auctions; NO direct INSERT/UPDATE —
-- place_bid() (0002) is the only writer.
create policy "bids public read" on public.bids
  for select using (exists (select 1 from public.auctions a where a.id = auction_id and a.status <> 'draft'));
create policy "bids own read" on public.bids
  for select using (bidder_id = auth.uid());

create policy "auction_events public read" on public.auction_events
  for select using (exists (select 1 from public.auctions a where a.id = auction_id and a.status <> 'draft'));

create policy "auction_winners public read" on public.auction_winners
  for select using (true);

create policy "auction_comments visible read" on public.auction_comments
  for select using (status = 'visible' or author_id = auth.uid() or public.has_any_role(array['Moderator', 'Administrator', 'Super Administrator']::public.app_role[]));
create policy "auction_comments insert authenticated" on public.auction_comments
  for insert with check (auth.uid() is not null and author_id = auth.uid());
create policy "auction_comments moderate" on public.auction_comments
  for update using (author_id = auth.uid() or public.has_any_role(array['Moderator', 'Administrator', 'Super Administrator']::public.app_role[]));
create policy "auction_comments delete by moderator/admin" on public.auction_comments
  for delete using (public.has_any_role(array['Moderator', 'Administrator', 'Super Administrator']::public.app_role[]));

-- ---------------------------------------------------------------------------
-- favorites / inquiries / notifications / reports
-- ---------------------------------------------------------------------------
create policy "favorites own only" on public.favorites
  for all using (profile_id = auth.uid());

create policy "inquiries insert authenticated" on public.inquiries
  for insert with check (auth.uid() is not null);
create policy "inquiries read own or showroom/admin" on public.inquiries
  for select using (
    profile_id = auth.uid()
    or (showroom_id is not null and public.is_showroom_member(showroom_id))
    or public.is_admin()
  );
create policy "inquiries update by showroom/admin" on public.inquiries
  for update using ((showroom_id is not null and public.is_showroom_member(showroom_id)) or public.is_admin());

create policy "notifications own only" on public.notifications
  for all using (profile_id = auth.uid());

create policy "reports insert authenticated" on public.reports
  for insert with check (auth.uid() is not null and (reporter_id is null or reporter_id = auth.uid()));
create policy "reports read own or moderator/admin" on public.reports
  for select using (
    reporter_id = auth.uid()
    or public.has_any_role(array['Moderator', 'Administrator', 'Super Administrator']::public.app_role[])
  );
create policy "reports resolve by moderator/admin" on public.reports
  for update using (public.has_any_role(array['Moderator', 'Administrator', 'Super Administrator']::public.app_role[]));

-- ---------------------------------------------------------------------------
-- audit_logs: admins read; nobody writes directly (functions/service role).
-- ---------------------------------------------------------------------------
create policy "audit_logs admin read" on public.audit_logs
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- homepage_content: public read of active slots; admins curate.
-- ---------------------------------------------------------------------------
create policy "homepage_content public read" on public.homepage_content
  for select using (active = true);
create policy "homepage_content admin write" on public.homepage_content
  for all using (public.is_admin());

-- ---------------------------------------------------------------------------
-- sheet_sync_*: admins read; writes are service-role only (no policy).
-- ---------------------------------------------------------------------------
create policy "sheet_sync_runs admin read" on public.sheet_sync_runs
  for select using (public.is_admin());
create policy "sheet_sync_records admin read" on public.sheet_sync_records
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Realtime: live bids / auction status / events (foundations only —
-- no bidding UI ships yet; the auctions page stays honestly empty
-- until a real auction row exists).
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.auctions;
alter publication supabase_realtime add table public.bids;
alter publication supabase_realtime add table public.auction_events;
