# Phase 4 — Live Auction Engine

Status: complete on `arena/ab444929-kazi-motors` (migration `0007_auctions.sql`
is a file for owner review/apply — never applied to production by the agent).

## What shipped

- **Atomic bid placement** — `place_bid(auction_id, amount)` rewritten:
  `FOR UPDATE` row lock re-reads status/ends_at/min increment inside the
  transaction; self-bidding blocked (bidder = creator, vehicle owner,
  showroom member, or admin/operator); positivity/integer checks; 5-second
  duplicate-bid guard; anti-sniping extension (+60 s when a bid lands inside
  the final 30 s) with a matching `extension` event and `auction_updates`
  row; honest error messages for every rejection path.
- **Auction closer** — `close_auction` finalises an ended auction exactly
  once (status guard + row lock): winner written on conflict-do-nothing,
  vehicle marked `sold` only from `published|pending|reserved`, best-effort
  winner notification, sanitised public events, audit log entry.
  `process_auctions()` starts due auctions, moves live → `ending_soon`,
  resumes stale `ending_soon`, closes ended ones, prunes >7-day
  `auction_updates`; returns counted JSON.
- **Admin RPCs** — `admin_create_auction` / `admin_reschedule_auction` /
  `admin_cancel_auction` (Administrator/Super Administrator only, `FOR
  UPDATE` guards on status, `audit_logs` rows, no hard deletes).
- **Privacy** — conditional drops of the public-read RLS policies from
  0003, `is_admin()`-gated re-grants, four sanitised views
  (`public_auctions` w/o reserve/bidder/created_by, `public_bids` exposing
  only the caller's own row, `public_auction_events` w/o actor,
  `public_auction_winners` w/o winner_id/reserve_met), `is_public_auction`
  SECURITY DEFINER helper for the updates-feed policy, publication swap to
  `auction_updates` only. Reserve prices and bidder identities never leave
  the admin surface/database.
- **Defect fixed from the Phase 0 audit** — 0004's *restrictive* "auctions
  admin gate" (`using public.is_admin()`) ANDed with every permissive
  policy, so non-admins read **0 rows** from `auctions` (the owner's
  observed 0-rows). Dropped in 0007 (0006 had already dropped the
  members/images/inquiries gates but not this one).
- **App surfaces** — public board `/auctions` (runs the closer first,
  honest empty state at 0 auctions), detail `/auctions/[id]`
  (bids/events/winner via sanitised views, sign-in CTA, bid form),
  `placeAuctionBid` server action with honest error mapping,
  `AuctionCountdown` (server-now based), `AuctionRealtime`
  (auction_updates → router.refresh, no-op without env),
  admin management `/admin/auctions` (create/schedule/reschedule/cancel
  with ConfirmDialog + audit, "Run closer" with counted result),
  admin KPI + sidebar entry, home ClosingBell wired to real auction data,
  sitemap auction URLs, login `next` whitelist + `/auctions`, privacy and
  terms bidding sections (EN + BN).
- **Bidder authentication** — bidding requires a signed-in user (UI CTA +
  server-side `auth.getUser()` recheck); self-bid prevention server-side.

## Migration 0007 (`supabase/migrations/0007_auctions.sql`) — owner review/apply

All drops are conditional (`if exists`); nothing edits 0001–0006:

1. Conditional drops of the permissive public-read policies on
   `auctions`, `bids`, `auction_events`, `auction_winners` (0003) and the
   `auctions`-specific grant.
2. Drops the restrictive `auctions admin gate` (0004 root cause of owner
   0-rows) — permissive `is_admin()` policies then govern access.
3. `is_admin()` read policies + `grant select on … to authenticated` on
   the four tables (0001 provides no `alter default privileges`).
4. `is_public_auction(uuid)` SECURITY DEFINER (returns true only for
   `scheduled|live|ending_soon|sold`), `grant execute … to public`;
   `auction_updates` read policy rewritten to use it (RLS subqueries run
   as the caller; anon has no base-table SELECT — the 0003 shape failed).
5. Four sanitised views replacing the leaking 0003 views.
6. `auction_updates` feed table (kind `bid|extension|status`, select-only
   for non-draft/cancelled, 2 indexes, 7-day prune) + `ALTER PUBLICATION
   supabase_realtime ADD TABLE auction_updates`.
7. Replaced `place_bid(uuid, integer)` (see above) — grant execute to
   `authenticated` only.
8. Replaced `close_auction(uuid)` (status guard, winner/sold/notification/
   events/audit; service-role only).
9. `process_auctions()` — counted starter/closer/resumer, JSON result.
10. `admin_create_auction` / `admin_reschedule_auction` /
    `admin_cancel_auction` with audit rows; published-only vehicle
    availability guard on create.

Verified in PGlite (0001–0007 + seed) and on real PostgreSQL 17.12.

## Tests

| Suite | Runner | Result |
| --- | --- | --- |
| `tests/phase4-auctions.test.ts` | PGlite (harness 0001–0007 + seed) | 1/1 PASS |
| `tests/phase4-concurrency.test.ts` | real PostgreSQL 17.12 (embedded, temp datadir) | 6/6 PASS |
| `tests/phase4-actions.test.ts` | mocked server actions | 11/11 PASS |
| full suite (12 files) | vitest | **81/81 PASS** |
| `tsc --noEmit` | — | PASS |
| `next build` | — | PASS (158 pages) |

Concurrency coverage (real PG): parallel distinct bids → final = global max
and `bid_count` = rows; identical stampede → exactly one accepted; closer
finalises exactly once across racing direct closers + processors
(`directCloses + processSum == 1`); bid-vs-close race on an expired auction
→ all rejections are honest ("auction has ended"/"auction is not live"),
close once, no phantom bids; not-expired auctions never finalise; parallel
`process_auctions` starts a due auction exactly once.

## Browser verification (headless Chromium, production build)

Evidence: `docs/phase4-evidence/{routes,browser-summary,interactions,privacy}.json`

- **332 route checks** (166 routes × 390/1280 px): non-200 = **0**
  (304 revalidations accepted; cache disabled in later runs), horizontal
  overflow = **0**, private-pattern matches in rendered text = **0**,
  `/admin`, `/admin/auctions`, `/dashboard/showroom` all land on `/login`
  signed-out.
- Missing-auction route (`/auctions/00000000-…`) serves the branded
  not-found page (content asserted).
- Interactions ×2 widths: theme toggle + persistence, EN/বাংলা toggle +
  persistence, watchlist save + persistence, compare checkbox +
  persistence, parts enquiry add, WhatsApp link
  `wa.me/8801625222458`, `/auctions` honest empty state with zero
  fabricated auction entries — **all pass**.
- One flaky `pageerror` (React #418) appeared per sweep on random,
  phase-4-untouched routes; isolated re-verification (3 clean reloads)
  reproduced **0** — recorded as `sweepErrors` vs `reproducedErrors` in
  the evidence file rather than hidden.
- External image `lh3.googleusercontent.com` (phase-1 showroom photo)
  fails inside this sandbox's network allowlist — recorded separately as
  `externalResourceFailures`, not an app error.

## Privacy scan

8 patterns / 431 files (git-tracked + `.next` build output) / **0 matches**.
Pattern definitions and the explicit allowlist (current public line,
Phase-1 published tel target, `phone.ts` sanitiser sample literals, README
sheet-sync account, UI placeholders, reserved-TLD test fixtures, publishable
anon JWTs) are documented in the scan header (`.cache/phase2-privacy.cjs`)
and mirrored in `docs/phase4-evidence/privacy.json`. Phase 4 added no
allowlist entry.

## Notes and limitations

- **Sandbox-only build workaround:** outbound access to
  `fonts.googleapis.com` is blocked here, so `next build` was run with
  `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` pointing at a local mock
  (`.cache/next-font-mock.cjs`, git-ignored). Normal environments must
  NOT set this variable; they fetch real Inter/JetBrains Mono as before.
- **Test-only devDependencies** (justified): `pg`, `@types/pg`,
  `@embedded-postgres/linux-x64` drive the real-PostgreSQL concurrency
  suite; `puppeteer-core` + `@sparticuz/chromium` drive the headless
  browser checks (`--no-save`, not in `package.json`). No runtime
  dependency changed.
- **Hosted Supabase unverified:** no production connector writes were
  made; hosted CRUD/storage/webhook paths remain owner-verifiable only.
- **Owner-side prerequisites unchanged from earlier phases:**
  `PRIVACY_DENYLIST_JSON` not yet set in Vercel (portal writes honestly
  error), n8n webhook env not configured (inquiries save, delivery
  honestly pending), staff direct-publish vs admin-approval still an open
  owner decision.
- **Pre-existing observation (not introduced here):** this Next 15.5 app
  answers `notFound()` inside dynamic segments with HTTP 200 + branded
  not-found content (cars/showrooms/enquire behave identically since
  Phase 1); true route-level misses return 404. Recorded for owner
  follow-up, unchanged outside the new auction route (whose metadata now
  calls `notFound()` canonically).
- Production auctions data remains genuinely empty until the owner
  schedules the first real auction; tests use non-production fixtures
  only.
