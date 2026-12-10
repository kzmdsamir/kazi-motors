-- KZ MOTORS — Supabase migration 0007 (Phase 4: live auction engine)
--
-- OWNER REVIEW FILE ONLY — apply through the owner-controlled release
-- process. This migration is transactional and SINGLE-RUN: it must be
-- applied exactly once, after 0006. It is NOT safe to re-run in whole
-- (duplicate CREATE statements fail and roll back). Every DROP of a
-- pre-existing object is conditional (IF EXISTS / guarded DO blocks)
-- so production policy/view/publication names cannot break the run.
-- No seeds, no auction rows, no accounts, no email/webhook config.
--
-- What this fixes (defects in the Phase 0 audit's 0002 foundation):
--  1. Nothing ever transitioned 'scheduled' -> 'live' or managed
--     'ending_soon' from the server clock (only a bid did, once).
--  2. Public reads leaked reserve_price, current_highest_bidder,
--     bidder_id, actor_id, winner_id and reserve_met — and the realtime
--     publication streamed full auction/bid rows to any subscriber.
--  3. place_bid executable by no one (0004 revoked without regrant),
--     no amount sanity check, self-bidding checks ignored membership
--     liveness and the auction creator, no operator-bid guard.
--  4. close_auction blindly overwrote vehicle status, had no conflict
--     guard on the winner row and no audit entry; no batch closer
--     entry point existed at all.
--  5. No admin create/schedule/cancel RPCs and no audit trail for the
--     auction lifecycle; direct table writes were policy-permissive.

-- ---------------------------------------------------------------------------
-- 1. Permissive policies removed (conditional drops — safe on any name).
--    Sellers/admins keep reading their own rows; the public now reads
--    through the sanitized views in section 3; writes go only through
--    the SECURITY DEFINER RPCs below.
-- ---------------------------------------------------------------------------
begin;
drop policy if exists "auctions public read" on public.auctions;
-- 0004's restrictive admin gate made the seller-read policy dead for
-- every non-admin: restrictive policies must also pass. Drop it; the
-- permissive owner-read policy below plus grants now scope reads.
drop policy if exists "auctions admin gate" on public.auctions;
drop policy if exists "auctions insert by owners/admins" on public.auctions;
drop policy if exists "auctions update by owner/admin" on public.auctions;
drop policy if exists "auctions delete by admin" on public.auctions;
drop policy if exists "bids public read" on public.bids;
drop policy if exists "auction_events public read" on public.auction_events;
drop policy if exists "auction_winners public read" on public.auction_winners;
-- Kept on purpose: "auctions owner read" (creator/showroom/admin) and
-- "bids own read" (a bidder sees only their own rows on the base table).

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='bids' and policyname='bids admin read') then
    create policy "bids admin read" on public.bids for select using (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='auction_events' and policyname='auction_events admin read') then
    create policy "auction_events admin read" on public.auction_events for select using (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='auction_winners' and policyname='auction_winners admin read') then
    create policy "auction_winners admin read" on public.auction_winners for select using (public.is_admin());
  end if;
end $$;

-- Base tables: anonymous browsing never touches them; authenticated users
-- keep SELECT filtered by RLS (seller/admin/own-bid only). No client
-- INSERT/UPDATE/DELETE on any auction table remains possible.
revoke all on public.auctions, public.bids, public.auction_events, public.auction_winners from public, anon, authenticated;
grant select on public.auctions, public.bids, public.auction_events, public.auction_winners to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Sanitized realtime feed. Only non-identifying, non-reserve state is
--    ever written here by SECURITY DEFINER RPCs; clients may SELECT it
--    for non-draft auctions and never write it.
-- ---------------------------------------------------------------------------
create table if not exists public.auction_updates (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  kind text not null check (kind in ('bid','extension','status')),
  status text,
  highest_bid integer,
  bid_count integer,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists auction_updates_auction_idx on public.auction_updates (auction_id, created_at);
create index if not exists auction_updates_created_idx on public.auction_updates (created_at);
alter table public.auction_updates enable row level security;
revoke all on public.auction_updates from public, anon, authenticated;
grant select on public.auction_updates to anon, authenticated;
-- Policy subqueries run as the caller, and anon holds no grant on the
-- base auctions table — a SECURITY DEFINER existence check keeps the
-- RLS predicate evaluable for every role without widening reads.
create or replace function public.is_public_auction(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.auctions where id = p_id and status not in ('draft','cancelled'))
$$;
grant execute on function public.is_public_auction(uuid) to public;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='auction_updates' and policyname='auction_updates public read') then
    create policy "auction_updates public read" on public.auction_updates
      for select using (public.is_public_auction(auction_id));
  end if;
end $$;

-- Realtime publication: stream only the sanitized feed. Full auction and
-- bid rows (reserve, bidder identity) must never reach subscribers.
do $$ begin
  if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='auctions') then
    alter publication supabase_realtime drop table public.auctions;
  end if;
  if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='bids') then
    alter publication supabase_realtime drop table public.bids;
  end if;
  if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='auction_events') then
    alter publication supabase_realtime drop table public.auction_events;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='auction_updates') then
    alter publication supabase_realtime add table public.auction_updates;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Public views — the only auction data anonymous browsing reads.
--    Deliberately excluded: reserve_price, reserve existence/met-status,
--    current_highest_bidder, created_by, bidder_id (except a viewer's
--    own), actor_id, winner_id. Vehicle facts are already public.
-- ---------------------------------------------------------------------------
drop view if exists public.public_auctions;
create view public.public_auctions with (security_barrier=true) as
  select a.id, a.vehicle_id, a.status, a.starting_price, a.min_increment,
         a.current_highest_bid, a.bid_count, a.starts_at, a.ends_at,
         a.snipe_window_seconds, a.snipe_extension_seconds,
         v.slug as vehicle_slug, v.make as vehicle_make, v.model as vehicle_model, v.year as vehicle_year,
         s.slug as showroom_slug, s.name as showroom_name
  from public.auctions a
  join public.vehicles v on v.id = a.vehicle_id
  left join public.showrooms s on s.id = a.showroom_id
  where a.status not in ('draft','cancelled');
revoke all on public.public_auctions from public, anon, authenticated;
grant select on public.public_auctions to anon, authenticated;

drop view if exists public.public_bids;
create view public.public_bids with (security_barrier=true) as
  select b.id, b.auction_id, b.amount, b.created_at,
         case when b.bidder_id = auth.uid() then b.bidder_id end as own_bidder_id
  from public.bids b
  join public.auctions a on a.id = b.auction_id
  where a.status not in ('draft','cancelled');
revoke all on public.public_bids from public, anon, authenticated;
grant select on public.public_bids to anon, authenticated;

drop view if exists public.public_auction_events;
create view public.public_auction_events with (security_barrier=true) as
  select e.id, e.auction_id, e.kind, e.payload, e.created_at
  from public.auction_events e
  join public.auctions a on a.id = e.auction_id
  where a.status not in ('draft','cancelled');
revoke all on public.public_auction_events from public, anon, authenticated;
grant select on public.public_auction_events to anon, authenticated;

drop view if exists public.public_auction_winners;
create view public.public_auction_winners with (security_barrier=true) as
  select w.auction_id, w.winning_bid, w.decided_at
  from public.auction_winners w
  join public.auctions a on a.id = w.auction_id
  where a.status not in ('draft','cancelled');
revoke all on public.public_auction_winners from public, anon, authenticated;
grant select on public.public_auction_winners to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. place_bid — atomic, server-authoritative bid placement (replaces 0002).
--    Fixes: positive-amount check; bids accepted while 'ending_soon';
--    self-bidding blocks active seller-side members AND the auction
--    creator AND platform operators; status recomputed every bid so an
--    anti-snipe extension past 15 minutes resumes 'live'; sanitized
--    realtime feed row. SELECT ... FOR UPDATE serialises concurrent
--    bidders: the minimum is always re-read under the lock.
-- ---------------------------------------------------------------------------
create or replace function public.place_bid(p_auction_id uuid, p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auction public.auctions;
  v_profile public.profiles;
  v_min integer;
  v_new_ends timestamptz;
  v_extended boolean := false;
  v_status text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if p_amount is null or p_amount < 1 then
    raise exception 'invalid bid amount';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile is null then
    raise exception 'no profile for caller';
  end if;
  if v_profile.suspended then
    raise exception 'account suspended';
  end if;
  if v_profile.role in ('Administrator', 'Super Administrator') then
    raise exception 'platform operators cannot bid';
  end if;

  select * into v_auction from public.auctions where id = p_auction_id for update;
  if v_auction is null then
    raise exception 'auction not found';
  end if;
  if v_auction.status not in ('live', 'ending_soon') then
    raise exception 'auction is not live';
  end if;
  if now() >= v_auction.ends_at then
    raise exception 'auction has ended';
  end if;

  -- Self-bidding: the auction creator and active members of the selling
  -- showroom can never bid on their own lot.
  if v_auction.created_by = auth.uid() then
    raise exception 'cannot bid on your own auction';
  end if;
  if v_auction.showroom_id is not null and exists (
    select 1 from public.showroom_members m
    where m.showroom_id = v_auction.showroom_id
      and m.profile_id = auth.uid()
      and m.active
  ) then
    raise exception 'cannot bid on your own showroom vehicle';
  end if;

  v_min := greatest(
    v_auction.starting_price,
    coalesce(v_auction.current_highest_bid, 0) + v_auction.min_increment
  );
  if p_amount < v_min then
    raise exception 'bid must be at least %', v_min;
  end if;

  -- Reject an identical rapid-fire duplicate (same bidder, same amount, <5s).
  if exists (
    select 1 from public.bids b
    where b.auction_id = p_auction_id and b.bidder_id = auth.uid()
      and b.amount = p_amount and b.created_at > now() - interval '5 seconds'
  ) then
    raise exception 'duplicate bid';
  end if;

  insert into public.bids (auction_id, bidder_id, amount)
  values (p_auction_id, auth.uid(), p_amount);

  -- Anti-sniping: a bid inside the final window extends from the
  -- scheduled end (30s window / 60s extension, 0002 contract).
  v_new_ends := v_auction.ends_at;
  if v_auction.ends_at - now() < make_interval(secs => v_auction.snipe_window_seconds) then
    v_new_ends := v_auction.ends_at + make_interval(secs => v_auction.snipe_extension_seconds);
    v_extended := true;
  end if;
  v_status := case when v_new_ends - now() < interval '15 minutes'
                   then 'ending_soon' else 'live' end;

  update public.auctions
  set current_highest_bid = p_amount,
      current_highest_bidder = auth.uid(),
      bid_count = bid_count + 1,
      ends_at = v_new_ends,
      status = v_status,
      updated_at = now()
  where id = p_auction_id;

  insert into public.auction_events (auction_id, kind, actor_id, payload)
  values (p_auction_id, 'bid', auth.uid(), jsonb_build_object('amount', p_amount, 'extended', v_extended));
  if v_extended then
    insert into public.auction_events (auction_id, kind, actor_id, payload)
    values (p_auction_id, 'extension', auth.uid(), jsonb_build_object('new_ends_at', v_new_ends));
  end if;
  insert into public.auction_updates (auction_id, kind, status, highest_bid, bid_count, ends_at)
  values (p_auction_id, case when v_extended then 'extension' else 'bid' end,
          v_status, p_amount, v_auction.bid_count + 1, v_new_ends);

  return jsonb_build_object(
    'auction_id', p_auction_id,
    'highest_bid', p_amount,
    'ends_at', v_new_ends,
    'extended', v_extended,
    'status', v_status,
    'bid_count', v_auction.bid_count + 1
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. close_auction — deterministic single-auction closer (replaces 0002).
--    Fixes: winner row conflict-guarded and NULL-bidder guarded; vehicle
--    only transitions published/pending/reserved -> sold (never a blind
--    overwrite back to 'published'); sanitized realtime + audit rows;
--    exactly-once via the row lock plus the live/ending_soon status
--    guard (a concurrent second closer observes the terminal status).
--    Reserve met-status stays in the admin-only table, never in events.
-- ---------------------------------------------------------------------------
create or replace function public.close_auction(p_auction_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auction public.auctions;
  v_reserve_met boolean;
  v_outcome text;
begin
  select * into v_auction from public.auctions where id = p_auction_id for update;
  if v_auction is null then
    raise exception 'auction not found';
  end if;
  if v_auction.status not in ('live', 'ending_soon') then
    return jsonb_build_object('auction_id', p_auction_id, 'outcome', 'already_closed', 'status', v_auction.status);
  end if;
  if now() < v_auction.ends_at then
    return jsonb_build_object('auction_id', p_auction_id, 'outcome', 'not_expired');
  end if;

  v_reserve_met := v_auction.reserve_price is null
    or coalesce(v_auction.current_highest_bid, 0) >= v_auction.reserve_price;

  if v_auction.bid_count > 0 and v_auction.current_highest_bidder is not null and v_reserve_met then
    v_outcome := 'sold';
    insert into public.auction_winners (auction_id, winner_id, winning_bid, reserve_met)
    values (p_auction_id, v_auction.current_highest_bidder, v_auction.current_highest_bid, v_reserve_met)
    on conflict (auction_id) do nothing;
    update public.vehicles
    set status = 'sold', updated_at = now()
    where id = v_auction.vehicle_id
      and status in ('published', 'pending', 'reserved');
    begin
      insert into public.notifications (profile_id, kind, title, body, link)
      values (v_auction.current_highest_bidder, 'auction_won', 'You won an auction',
              'Your bid won. The KZ MOTORS team will contact you on WhatsApp to confirm papers and settlement.',
              '/auctions/' || p_auction_id);
    exception when others then
      -- The winner notice is best-effort; closing must never roll back.
      null;
    end;
  else
    -- No sale (no bids, or reserve not met): the listing keeps its
    -- current status — nothing to revert, nothing invented.
    v_outcome := 'ended';
  end if;

  update public.auctions set status = v_outcome, updated_at = now() where id = p_auction_id;
  insert into public.auction_events (auction_id, kind, payload)
  values (p_auction_id, 'closed', jsonb_build_object('outcome', v_outcome));
  insert into public.auction_updates (auction_id, kind, status)
  values (p_auction_id, 'status', v_outcome);
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, metadata_diff)
  values (auth.uid(), 'system', 'auction_closed', 'auctions', p_auction_id,
          jsonb_build_object('outcome', v_outcome));

  return jsonb_build_object('auction_id', p_auction_id, 'outcome', v_outcome);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. process_auctions — the closer entry point. No parameters (so a
--    public EXECUTE grant cannot be abused for input), time-based and
--    idempotent only. Runs the full lifecycle off the server clock:
--      scheduled -> live (starts_at due)
--      live -> ending_soon (<15 min left) and back after anti-snipe
--      live/ending_soon past ends_at -> close_auction (exactly once)
--    plus 7-day pruning of the realtime feed. SKIP LOCKED never fights
--    an in-flight place_bid; the bid either extends the auction first or
--    is rejected against the already-terminal status.
-- ---------------------------------------------------------------------------
create or replace function public.process_auctions()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_started int := 0;
  v_soon int := 0;
  v_live int := 0;
  v_closed int := 0;
  v_out text;
  v_rec record;
begin
  for v_rec in
    select id from public.auctions
    where status = 'scheduled' and starts_at <= now()
    order by starts_at
    for update skip locked
  loop
    update public.auctions set status = 'live', updated_at = now() where id = v_rec.id;
    insert into public.auction_events (auction_id, kind, payload) values (v_rec.id, 'started', '{}'::jsonb);
    insert into public.auction_updates (auction_id, kind, status) values (v_rec.id, 'status', 'live');
    v_started := v_started + 1;
  end loop;

  for v_rec in
    select id from public.auctions
    where status = 'live' and ends_at > now() and ends_at - now() < interval '15 minutes'
    order by ends_at
    for update skip locked
  loop
    update public.auctions set status = 'ending_soon', updated_at = now() where id = v_rec.id;
    insert into public.auction_updates (auction_id, kind, status) values (v_rec.id, 'status', 'ending_soon');
    v_soon := v_soon + 1;
  end loop;

  for v_rec in
    select id from public.auctions
    where status = 'ending_soon' and ends_at - now() >= interval '15 minutes'
    for update skip locked
  loop
    update public.auctions set status = 'live', updated_at = now() where id = v_rec.id;
    insert into public.auction_updates (auction_id, kind, status) values (v_rec.id, 'status', 'live');
    v_live := v_live + 1;
  end loop;

  for v_rec in
    select id from public.auctions
    where status in ('live', 'ending_soon') and ends_at <= now()
    order by ends_at
    for update skip locked
  loop
    select coalesce(public.close_auction(v_rec.id)->>'outcome', '') into v_out;
    if v_out in ('sold', 'ended') then
      v_closed := v_closed + 1;
    end if;
  end loop;

  delete from public.auction_updates where created_at < now() - interval '7 days';

  return jsonb_build_object(
    'started', v_started,
    'ending_soon', v_soon,
    'resumed_live', v_live,
    'closed', v_closed
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Admin lifecycle RPCs — create / reschedule / cancel, each writing an
--    audit_logs row in the same transaction. No hard delete anywhere.
--    Reserve price is accepted here and never leaves the admin boundary.
-- ---------------------------------------------------------------------------
create or replace function public.admin_create_auction(
  p_vehicle uuid,
  p_starting integer,
  p_reserve integer,
  p_min_increment integer,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_showroom uuid;
  v_status text;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  if p_starting is null or p_starting < 1 or p_starting > 1000000000 then
    raise exception 'invalid starting price';
  end if;
  if p_min_increment is null or p_min_increment < 1 or p_min_increment > 1000000000 then
    raise exception 'invalid bid increment';
  end if;
  if p_reserve is not null and (p_reserve < p_starting or p_reserve > 1000000000) then
    raise exception 'reserve must be at least the starting price';
  end if;
  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception 'invalid schedule';
  end if;
  if p_ends_at <= now() then
    raise exception 'end time must be in the future';
  end if;
  select showroom_id, status into v_showroom, v_status
  from public.vehicles where id = p_vehicle;
  if not found then
    raise exception 'vehicle not found';
  end if;
  if v_status <> 'published' then
    raise exception 'vehicle unavailable for auction';
  end if;

  insert into public.auctions
    (vehicle_id, showroom_id, status, starting_price, reserve_price, min_increment, starts_at, ends_at, created_by)
  values
    (p_vehicle, v_showroom, 'scheduled', p_starting, p_reserve, p_min_increment, p_starts_at, p_ends_at, auth.uid())
  returning id into v_id;

  insert into public.auction_events (auction_id, kind, actor_id, payload)
  values (v_id, 'created', auth.uid(), '{}'::jsonb);
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, metadata_diff)
  values (auth.uid(), public.current_role()::text, 'auction_created', 'auctions', v_id,
          jsonb_build_object('changed_columns', jsonb_build_array('status', 'starts_at', 'ends_at')));
  return v_id;
end;
$$;

create or replace function public.admin_reschedule_auction(
  p_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auction public.auctions;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  if p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception 'invalid schedule';
  end if;
  if p_ends_at <= now() then
    raise exception 'end time must be in the future';
  end if;
  select * into v_auction from public.auctions where id = p_id for update;
  if v_auction is null then
    raise exception 'auction not found';
  end if;
  if v_auction.status not in ('draft', 'scheduled') then
    raise exception 'only unsold, not-yet-live auctions can be rescheduled';
  end if;
  update public.auctions
  set starts_at = p_starts_at, ends_at = p_ends_at, updated_at = now()
  where id = p_id;
  insert into public.auction_updates (auction_id, kind, status, ends_at)
  values (p_id, 'status', v_auction.status, p_ends_at);
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, metadata_diff)
  values (auth.uid(), public.current_role()::text, 'auction_rescheduled', 'auctions', p_id,
          jsonb_build_object('changed_columns', jsonb_build_array('starts_at', 'ends_at')));
end;
$$;

create or replace function public.admin_cancel_auction(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auction public.auctions;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  select * into v_auction from public.auctions where id = p_id for update;
  if v_auction is null then
    raise exception 'auction not found';
  end if;
  if v_auction.status in ('sold', 'ended', 'cancelled') then
    raise exception 'auction already finished';
  end if;
  update public.auctions set status = 'cancelled', updated_at = now() where id = p_id;
  insert into public.auction_events (auction_id, kind, actor_id, payload)
  values (p_id, 'cancelled', auth.uid(), '{}'::jsonb);
  insert into public.auction_updates (auction_id, kind, status)
  values (p_id, 'status', 'cancelled');
  insert into public.audit_logs (actor_id, actor_role, action, target_type, target_id, metadata_diff)
  values (auth.uid(), public.current_role()::text, 'auction_cancelled', 'auctions', p_id,
          jsonb_build_object('changed_columns', jsonb_build_array('status')));
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Execution grants.
--    place_bid: authenticated bidders only (never anon — bidder
--    authentication is required at the SQL layer, not just the UI).
--    process_auctions: public (parameterless, time-based, idempotent;
--    the public auction page runs it so state is always fresh without
--    a cron dependency, and admins can run it explicitly).
--    admin_*: authenticated only, is_admin() enforced inside.
--    close_auction stays service_role-only from 0004 (CREATE OR REPLACE
--    preserved that ACL); process_auctions calls it as its owner.
-- ---------------------------------------------------------------------------
grant execute on function public.place_bid(uuid, integer) to authenticated;
revoke execute on function public.place_bid(uuid, integer) from public, anon;

grant execute on function public.process_auctions() to public;

revoke execute on function public.admin_create_auction(uuid, integer, integer, integer, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_create_auction(uuid, integer, integer, integer, timestamptz, timestamptz) to authenticated;
revoke execute on function public.admin_reschedule_auction(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_reschedule_auction(uuid, timestamptz, timestamptz) to authenticated;
revoke execute on function public.admin_cancel_auction(uuid) from public, anon;
grant execute on function public.admin_cancel_auction(uuid) to authenticated;

commit;

-- End of migration 0007 — single-run, transactional, no seed rows.
