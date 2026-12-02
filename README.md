# Kazi Motors

Bangladesh automotive marketplace + Japanese reconditioned car-parts shop —
a production Next.js web app (App Router + TypeScript + Tailwind CSS).

Live: https://kazi-motors-app.vercel.app

## What it is

- **Marketplace (new, Dec 2026):** vehicle listings, Uttara showroom
  directory (140 showrooms), live-auctions page, compare drawer,
  watchlist, admin command center, showroom owner portal — all on real
  data synced from Google Sheets (see "Data & Sheet sync").
- **Parts shop (since Nov 2026):** searchable 32-part catalogue across 11
  categories (price on request, the way the Dhaka trade works), an enquiry
  list saved on the buyer's device, a chassis-number part finder, full
  English / Bangla, and a Dholaikhal sourcing explainer.
- No backend, no accounts, no payments yet — see "What still needs a
  database".

## Routes

| Route | What it is |
| --- | --- |
| `/` | Marketplace homepage: vehicle finder, live auctions, trending cars, showrooms, recently listed, FAQ, WhatsApp contact |
| `/cars` | Vehicle listings with URL-synced filters + sorting |
| `/cars/[slug]` | Vehicle detail: spec grid, papers transparency, WhatsApp inquiry, watchlist, compare, similar vehicles |
| `/showrooms` | 140-showroom directory with area filter + search |
| `/showrooms/[slug]` | Showroom storefront: info card, Open in Maps, Available Cars / Live Auctions / Recently Sold tabs |
| `/auctions` | Live auctions (honest empty state — no auctions exist yet) |
| `/parts` | The 32-part catalogue, enquiry list, chassis finder |
| `/admin` | Admin command center: KPIs, moderation queues, Sheet Sync Console, audit-log plan (noindex) |
| `/dashboard/showroom` | Showroom owner portal UI (noindex; sign-in needs a database) |

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (must pass before deploy) |
| `npm run start` | Serve the production build |
| `npm run typecheck` | TypeScript check, no emit |
| `node scripts/sync-sheets.mjs` | Re-fetch both Google Sheets into `src/data/` (see below) |

## Data & Sheet sync

All marketplace data is synced from two Google Sheets (account
kzmidea24@gmail.com) into `src/data/showrooms.json` and
`src/data/vehicles.json` by `scripts/sync-sheets.mjs` — deterministic and
idempotent (stable slugs, per-row hashes, no duplicates on re-run):

- **Showrooms:** "Uttara Car Showrooms — A-Z (29 Nov 2026)"
  (`13hE1gEbEjS0JmsvOin6T22s1LVwuGXBcBcrHengRU84`) — 140 rows.
- **Vehicles:** "Car Sales MVP - Succeed and Probox"
  (`12MpNmfJPbM-tQ6zDyBzs9HZRBbC_QasavDRy4D66xZ4`, Inventory tab) — 2 rows:
  the business's own Toyota Succeed (2003, asking ৳6,20,000) and Toyota
  Probox (2004, asking ৳6,55,000), sold as KZ Motors house stock.
- **Price note:** the sheet still says ৳6,50,000 for the Succeed; the sync
  script overrides it to the confirmed current asking price ৳6,20,000 and
  logs a warning when the sheet differs.
- **Privacy (hard rule):** no personal phone, chassis number, engine
  number, or owner name is ever published. All public contact goes through
  the centralized WhatsApp `+8801625222458` (`lib/config/contact.ts`,
  overridable via `NEXT_PUBLIC_WHATSAPP_NUMBER`). The sync script aborts if
  a forbidden value ever slips into the public JSON.
- **Honesty rules:** mileage is "Not stated" (never invented); every
  showroom shows "No cars listed yet" (no showroom-mapped vehicles exist);
  the auctions page is an honest empty state (no auctions exist, Cars & Bids
  live capture is blocked with HTTP 403 from this environment).

## Project structure

```
src/
  app/            App Router pages (see Routes), layout, metadata, sitemap
  components/     Header, Footer, SiteShell, VehicleCard, ShowroomCard,
                  CompareDrawer, WhatsAppFloat, ClosingBell, Catalog,
                  PartCard, CartDrawer, ChassisFinder, InfoSections, Toast
  context/        Language, cart (localStorage), catalogue filters,
                  theme (dark-first), toast — one AppProvider
  data/           Typed parts catalogue (32 parts) + synced showrooms.json
                  + vehicles.json + sync-meta.json
  lib/            i18n (EN/BN), data accessors, types, BDT formatter
                  (South Asian grouping), WhatsApp links, compare/watchlist
scripts/          sync-sheets.mjs — Google Sheet sync (see above)
.agents/skills/   kz-motors-design-system skill (also in .claude/skills/)
public/
  favicon.svg     robots.txt (disallows /admin, /dashboard, /api)
```

## Design

Garage HUD dark-first (`kz-motors-design-system` skill): obsidian canvas
`#0B0D10`, surfaces `#13161B`, crimson `#E61E2A` CTAs, emerald live
accents, amber closing-bell timers, tabular-nums on all prices/timers/KPIs,
BDT South Asian grouping (`৳ 6,20,000`), light-mode toggle persisted.
Line icons and monogram tiles only; no vehicle/showroom photos exist, so
none are shown ("Photos coming soon") and nothing on the site is invented.

## Deploy (Vercel)

1. Import this repository in Vercel (Framework preset: Next.js).
2. Optional: set `NEXT_PUBLIC_SITE_URL` to the live domain (sitemap +
   canonical URLs) and `NEXT_PUBLIC_WHATSAPP_NUMBER` to override the
   WhatsApp contact.
3. Deploy. No environment secrets are needed for the current build.

## What still needs a database

There is **no database** in this repo (no Supabase/Postgres project). The
following are UI + real read data only, and need a Supabase project before
they can work for real — see `docs/handover-2026-12-02.md` for the exact
list: user auth + 8-role RBAC/RLS, transactional bidding + anti-sniping +
realtime, admin writes (approve/reject/feature), audit-log persistence,
inquiry/notification storage, and server-triggered Sheet sync.

## Notes

- All part prices are confirmed on enquiry — nothing is invented.
- Parts are reconditioned, sourced from Japan via Dholaikhal.
- The enquiry list, chassis requests, watchlist, and compare list live in
  the buyer's browser (localStorage) — nothing is sent to a server.
- No third-party analytics or trackers anywhere in the repo.
