-- KZ MOTORS — Supabase migration 0002
-- Live auction engine: auctions, bids, auction_events, auction_winners,
-- auction_comments + the atomic bid-placement function.
--
-- STATUS: PREPARED ONLY — apply after 0001, only once the Supabase
-- project exists. Source: master prompt §7 (server-authoritative
-- auctions, anti-sniping 30s / 60s, deterministic closing).
-- No payment processing is included: post-auction settlement is
-- WhatsApp/admin-coordinated, per the master prompt compliance boundary.

-- ---------------------------------------------------------------------------
-- auctions
-- ---------------------------------------------------------------------------
create table if not exists public.auctions (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  showroom_id uuid references public.showrooms (id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'scheduled', 'live', 'ending_soon', 'sold', 'ended', 'cancelled')),
  starting_price integer not null, -- BDT
  reserve_price integer, -- null = no reserve
  min_increment integer not null default 5000, -- BDT
  current_highest_bid integer,
  current_highest_bidder uuid references public.profiles (id),
  bid_count integer not null default 0,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  snipe_window_seconds integer not null default 30,
  snipe_extension_seconds integer not null default 60,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists auctions_status_idx on public.auctions (status, ends_at);
create index if not exists auctions_vehicle_idx on public.auctions (vehicle_id);

create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  bidder_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null, -- BDT
  created_at timestamptz not null default now()
);
create index if not exists bids_auction_idx on public.bids (auction_id, created_at desc);

create table if not exists public.auction_events (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  kind text not null
    check (kind in ('created', 'approved', 'started', 'bid', 'extension', 'closed', 'cancelled')),
  actor_id uuid references public.profiles (id),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists auction_events_auction_idx on public.auction_events (auction_id, created_at);

create table if not exists public.auction_winners (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null unique references public.auctions (id) on delete cascade,
  winner_id uuid not null references public.profiles (id),
  winning_bid integer not null, -- BDT
  reserve_met boolean not null,
  decided_at timestamptz not null default now()
);

create table if not exists public.auction_comments (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  created_at timestamptz not null default now()
);
create index if not exists auction_comments_auction_idx on public.auction_comments (auction_id, created_at);

-- ---------------------------------------------------------------------------
-- place_bid — atomic, server-authoritative bid placement.
-- Locks the auction row (SELECT ... FOR UPDATE) so concurrent bids
-- cannot race. Validates: caller is authenticated and not suspended,
-- caller does not own the vehicle/showroom, auction is LIVE, now < ends_at,
-- amount >= starting_price or current_highest_bid + min_increment, and no
-- identical rapid-fire duplicate. A bid inside the final snipe window
-- extends ends_at by snipe_extension_seconds and records an EXTENSION
-- event. Returns the new ends_at + highest bid as JSON.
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
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile is null then
    raise exception 'no profile for caller';
  end if;
  if v_profile.suspended then
    raise exception 'account suspended';
  end if;

  select * into v_auction from public.auctions where id = p_auction_id for update;
  if v_auction is null then
    raise exception 'auction not found';
  end if;
  if v_auction.status <> 'live' then
    raise exception 'auction is not live';
  end if;
  if now() >= v_auction.ends_at then
    raise exception 'auction has ended';
  end if;
  -- Cannot bid on your own showroom's vehicle.
  if v_auction.showroom_id is not null and exists (
    select 1 from public.showroom_members m
    where m.showroom_id = v_auction.showroom_id and m.profile_id = auth.uid()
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

  -- Reject an identical rapid-fire duplicate (same bidder, same amount, < 5s).
  if exists (
    select 1 from public.bids b
    where b.auction_id = p_auction_id and b.bidder_id = auth.uid()
      and b.amount = p_amount and b.created_at > now() - interval '5 seconds'
  ) then
    raise exception 'duplicate bid';
  end if;

  insert into public.bids (auction_id, bidder_id, amount)
  values (p_auction_id, auth.uid(), p_amount);

  -- Anti-sniping: bid inside the final window extends the auction.
  v_new_ends := v_auction.ends_at;
  if v_auction.ends_at - now() < make_interval(secs => v_auction.snipe_window_seconds) then
    v_new_ends := v_auction.ends_at + make_interval(secs => v_auction.snipe_extension_seconds);
    v_extended := true;
  end if;

  update public.auctions
  set current_highest_bid = p_amount,
      current_highest_bidder = auth.uid(),
      bid_count = bid_count + 1,
      ends_at = v_new_ends,
      status = case when v_new_ends - now() < interval '15 minutes' then 'ending_soon' else status end,
      updated_at = now()
  where id = p_auction_id;

  insert into public.auction_events (auction_id, kind, actor_id, payload)
  values (p_auction_id, 'bid', auth.uid(), jsonb_build_object('amount', p_amount, 'extended', v_extended));

  if v_extended then
    insert into public.auction_events (auction_id, kind, actor_id, payload)
    values (p_auction_id, 'extension', auth.uid(), jsonb_build_object('new_ends_at', v_new_ends));
  end if;

  return jsonb_build_object(
    'auction_id', p_auction_id,
    'highest_bid', p_amount,
    'ends_at', v_new_ends,
    'extended', v_extended
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- close_auction — deterministic closer (run from a scheduled job, e.g.
-- pg_cron or a Vercel cron hitting a service-role endpoint). Transitions
-- expired LIVE auctions to SOLD (reserve met, or no-reserve with >= 1 bid)
-- or ENDED, writes the authoritative auction_winners row, updates the
-- vehicle status, and emits notifications. Idempotent: only touches
-- auctions still 'live'/'ending_soon' past ends_at.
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

  if v_auction.bid_count > 0 and v_reserve_met then
    v_outcome := 'sold';
    insert into public.auction_winners (auction_id, winner_id, winning_bid, reserve_met)
    values (p_auction_id, v_auction.current_highest_bidder, v_auction.current_highest_bid, v_reserve_met);
    update public.vehicles set status = 'sold', updated_at = now() where id = v_auction.vehicle_id;
    insert into public.notifications (profile_id, kind, title, body, link)
    values (v_auction.current_highest_bidder, 'auction_won', 'You won an auction',
            'Your bid won. The KZ MOTORS team will contact you on WhatsApp to confirm papers and settlement.',
            '/auctions');
  else
    v_outcome := 'ended';
    update public.vehicles set status = 'published', updated_at = now() where id = v_auction.vehicle_id;
  end if;

  update public.auctions set status = v_outcome, updated_at = now() where id = p_auction_id;
  insert into public.auction_events (auction_id, kind, payload)
  values (p_auction_id, 'closed', jsonb_build_object('outcome', v_outcome, 'reserve_met', v_reserve_met));

  return jsonb_build_object('auction_id', p_auction_id, 'outcome', v_outcome);
end;
$$;
