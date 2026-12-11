# Phase 5 — Server Sheet Sync, SEO and Full Bangla

Branch: `arena/ab444929-kazi-motors` · PR: #4 · Migration delivered as file only: `supabase/migrations/0008_sheet_sync.sql`

## 1. Server-side sheet sync

Ported the proven client-side sync (`scripts/sync-sheets.mjs`) to a first-party
server module — no third-party runtime dependency (`hatch_gws_cli` is gone and is
never coming back):

- `src/lib/server/sheet-sync.ts` — CSV fetch + parse, privacy scrub, mapping, write path.
- `src/app/admin/actions/sync.ts` — `runSheetSyncAction()`, admin-gated server action.
- `src/components/admin/SyncTrigger.tsx` — Operations panel button with run result
  (counts, warnings, duration) and a bilingual (EN/BN) explanation.

### Sources and ranges (unchanged from the client sync)

| Source | Range | Maps to |
| --- | --- | --- |
| Uttara showrooms sheet | `A1:J200` | `public_showrooms` (via `showrooms` table) |
| Car sales MVP sheet | `A1:U10` | `vehicles` (via `catalog_cars` read path) |

Columns 4, 7, 8, 13, 18, 19, 20 are never read (personal/financial columns).

### Privacy rules — fail-closed, app-side

- The sheet's **Address** column is read only to be discarded: the street
  address is never written to `showrooms.address` (stays NULL — "withheld").
- **Showroom phone** and **any personal phone** are never written to any column.
- **Chassis/engine/owner/floor price/plate** values found inside any text field
  abort that row (`recordRow` error) — same denylist as the client sync
  (`scrubCheck` with `PRIVATE_PATTERNS`; denylist entries must be *contained in*
  the payload to fire — direction fixed in this phase).
- Failed fetch (non-200, HTML instead of CSV, empty body) → run status `failed`
  with a redacted, non-leaky error; **no partial publish from a failed source**.
- Writes go through existing RLS-backed tables only; the run history tables are
  administrator-visible (see migration 0008 §4).
- Photos sidecar from the client sync is intentionally not ported (media stays
  in Supabase Storage through the admin media manager).

### Honest limitations

- The sandbox cannot reach `docs.google.com`, so an end-to-end run here fails
  closed (verified by test with mocked fetch; live run is for the owner's
  environment after sharing the sheets with the service account).
- Sheet service-account credentials are **not** configured and are never asked
  for in chat; the sync reports a clear failure until the owner wires the
  secret (Vercel env) themselves.

## 2. SEO

- `metadataBase` from `NEXT_PUBLIC_SITE_URL` (fallback: the existing Vercel URL).
- JSON-LD: `WebSite` + `Organization` (root), `ItemList` (cars, showrooms,
  auctions), `BreadcrumbList` (cars/showrooms/auctions/parts details),
  `Event` (auctions with a start/end).
- Canonicals on public pages; `robots: noindex` on `/login`, `/auth/confirm`,
  `/auth/reset-password` (layouts added).
- `/robots.txt` allows everything except `/admin`, `/dashboard/`, `/api/` and
  points at `/sitemap.xml` (200, static, real slugs from the seed catalogue).
- No invented counts or claims anywhere (deferred do-not-fix items from the
  owner remain untouched).

## 3. Full Bangla (EN/BN toggle everywhere)

- New `src/components/T.tsx` — server-component bilingual text (`<T en bn/>`);
  new `src/components/WaLink.tsx` — server `wa.me` links with localized labels.
- Client components use the existing `useLanguage()` from AppContext with
  inline `bn` ternaries (state-stored messages store **keys**, not rendered
  strings, so they repaint on language change).
- Covered: all public pages (home, cars, car detail, showrooms, showroom
  detail, parts, auctions, auction detail, privacy, terms, sell-your-car,
  login, reset-password, not-found, error) **and** the admin/portal surface
  (admin home, all nav/section labels, content editor forms, workflow forms,
  media manager, operations incl. sync trigger, portal page + portal form,
  admin auctions list/create/row actions/closer, sign-out, copy command).
- Server-action feedback: the bid action carries a hidden `lang` field and
  returns EN/BN messages; other actions keep their existing English messages.
- Deliberate exceptions (documented, not oversights): `global-error.tsx`
  (outside the provider), SEO metadata copy, and server `aria-label`s that
  cannot read the language cookie (Header/QuickFinderBar client aria-labels
  are bilingual).

## 4. Migration 0008 (file only — owner applies)

`supabase/migrations/0008_sheet_sync.sql`, wrapped in `begin/commit`, all
drops conditional:

1. `showrooms.address` → `DROP NOT NULL` (synced showrooms store NULL rather
   than fabricate a street address; owner-entered addresses unaffected).
2. `sheet_sync_runs.initiated_by text` (short admin label — never a credential).
3. `sheet_sync_records_run_idx` on `(run_id)` — drop-then-create, FK has
   `ON DELETE CASCADE`.
4. `REVOKE` sync history from `public`/`anon`, `GRANT SELECT` to
   `authenticated` (row policies from 0003 keep it admin-only).

Verified by `tests/phase5-sheet-sync.test.ts` Suite B on PGlite: applied on top
of 0001–0007 + seed, then **applied a second time** (idempotent), with
structural assertions (nullable address, `initiated_by`, FK `CASCADE`, grants)
and a functional insert.

**Never applied to production by the agent.**

## 5. Verification (this phase)

| Check | Result |
| --- | --- |
| `npm test` | **91/91** (13 files) — Phase 5 adds 10 sync/0008 tests |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0, **158 pages** (font mock is sandbox-only) |
| Route sweep (390+1280) | **332 checks / 166 routes**: non-200 **0**, overflow **0**, private-match **0**, admin → login **6/6** |
| Sweep JS errors | 2 (React #418 flaky), **reproduced on reload 0** |
| External resources | 2 (one blocked `lh3.googleusercontent.com` image, same as Phase 4) |
| Interactions (2 widths) | **8×2 PASS** (theme, language, watchlist, compare, parts enquiry, WhatsApp, auctions empty state, no fabrication) |
| Bangla browser toggle | **13/13** public routes ≥25 Bengali chars after clicking বাংলা (528–8761), 0 page errors |
| Privacy scan | **494 files, 0 matches** (8 patterns; Phase 5 adds documented `tests/` skips for negative fixtures) |
| Evidence | `docs/phase5-evidence/*.json` |

## 6. Schedule proposals (NOT created — owner decides)

No cron, scheduled job, or Vercel cron exists in this phase, by instruction.

**A. Sheet sync — proposed: weekly, low-traffic window**
- Cadence: `0 4 * * 1` (Mondays 04:00 UTC ≈ 10:00 Dhaka) — showroom/car data
  changes weekly at most; a weekly pull keeps the catalogue fresh without
  hammering the Google Sheets quota.
- Alternative if inventory turns daily: `0 4 * * *` (daily 04:00 UTC).
- Implementation options for the owner: (1) Vercel Cron hitting a guarded
  route that calls the same `runSheetSync` server logic with a shared secret
  header, or (2) keep it manual — the Operations "Run sync now" button works
  today with zero scheduler. Manual is the default until the owner opts in.
- Guardrails for whichever is chosen: at most one run at a time (the run
  table already records start/finish), fail-closed on fetch/privacy errors,
  never store credentials in the repo.

**B. Auction closer — proposed: keep request-time processing, add an hourly safety net**
- Current honest state (unchanged): closers run whenever `/auctions` loads and
  from the admin closer button — no background scheduler.
- Proposal once the owner wants true hands-off settlement: an hourly Vercel
  Cron calling `process_auctions()` (idempotent, exactly-once by design in
  0007). This is a safety net, not a replacement: request-time processing
  stays so bidders see settlements immediately.
- Anti-snipe (+60 s final-30 s) and exactly-once semantics are already in the
  database functions; the cron only widens the settlement latency bound from
  "next page view" to ≤ 1 hour for auctions whose page nobody opens.

## 7. Known honest states carried forward

- n8n inquiry webhook: unconfigured — inquiries save to `error_queue`
  honestly; no delivery is claimed.
- No background scheduler of any kind (see §6 for proposals only).
- `postharvest.space` on hold; JSON/typed-catalogue fallbacks intact.
- Google Docs connector is OFF; supabase connector is ON but was not used to
  write anything (no production writes of any kind this phase).
