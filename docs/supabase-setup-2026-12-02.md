# KZ MOTORS — Supabase Setup (2 Dec 2026)

Project status: **LIVE — the project already exists.** Created 2 Dec 2026
by the parent via the browser: **kazi-motors**, ref
`nxobzjuneloweznqwofm`, URL `https://nxobzjuneloweznqwofm.supabase.co`,
region Singapore (`ap-southeast-1`), Free plan, org KZ MOTORS.

## Env vars — already set (do not re-add)

Set by the parent in Vercel (Production) on 2 Dec 2026:

| Name | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel env (Production) | Public project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel env (Production) | Public by design; safe in client code |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel secrets | **Never** in client code, never in the repo |
| `DATABASE_URL` | Vercel secrets | **Never** in client code, never in the repo |

The app only ever reads the two `NEXT_PUBLIC_*` names in code. The
service-role key and the database password are **not** in this repo, not
in chat, and not needed for any step below — the parent runs everything
through the signed-in Supabase dashboard, which needs no password.

Local testing uses a gitignored `.env.local` with the two public vars
only (the anon key is public by design).

## What the parent must run (in order)

All steps run in the **Supabase SQL editor** (dashboard → SQL Editor →
New query, paste the file, Run), except the user creation, which is in
Authentication. No CLI, no password, no `vercel env pull` (that would
pull secrets — do not run it).

### Step 1 — Migrations (in this exact order)

| # | File (in this repo) | What it creates |
| --- | --- | --- |
| 1 | `supabase/migrations/0001_init.sql` | Core schema: `roles`, `permissions`, `role_permissions`, `profiles` (+ `app_role` enum + auto-create trigger on `auth.users`), `showrooms`, `showroom_members`, `showroom_documents`, `vehicles`, `vehicle_images`, `vehicle_documents`, `favorites`, `inquiries`, `notifications`, `reports`, `audit_logs`, `homepage_content`, `sheet_sync_runs`, `sheet_sync_records` |
| 2 | `supabase/migrations/0002_auctions.sql` | `auctions`, `bids`, `auction_events`, `auction_winners`, `auction_comments` + atomic `place_bid()` (row lock, anti-sniping 30s/60s) + `close_auction()` |
| 3 | `supabase/migrations/0003_rls.sql` | RLS for all 8 roles + Realtime on `auctions`, `bids`, `auction_events` |

### Step 2 — Seed data

File: `supabase/seed.sql` (generated from `src/data/*.json` by
`python3 scripts/generate-seed.py` — 140 showrooms, 2 cars, 9 verified
Succeed photos; no floor prices, no click counts, no spreadsheet IDs,
no private identifiers). Safe to re-run (upserts on slug).

### Step 3 — Verify (SQL editor)

```sql
select count(*) from public.showrooms;       -- expect 140
select count(*) from public.vehicles;        -- expect 2
select count(*) from public.vehicle_images;  -- expect 9
select count(*) from public.roles;           -- expect 8
select slug, status from public.vehicles;    -- both 'published'
```

### Step 4 — First admin user (exact steps)

1. Supabase dashboard → **Authentication → Users → Add user**.
2. Email: kz's email (the one he uses for the project — confirm with
   him which one; do not guess). Set a strong password, **confirm the
   user** (tick "auto-confirm" / confirm email as offered) so sign-in
   works immediately.
3. Sign-in once is not needed yet. In the **SQL editor**, run:
   ```sql
   update public.profiles
   set role = 'Administrator'
   where id = (select id from auth.users where email = '<kz email>');
   ```
   (Replace `<kz email>` with the exact email from step 2.)
4. Verify:
   ```sql
   select id, role from public.profiles;
   -- the new row must read 'Administrator'
   ```
   New sign-ups start as `Buyer` automatically (trigger in 0001); only
   this SQL promotes someone to admin. Never promote by editing the
   enum — use the update above.
5. Sign in at `https://kazi-motors-app.vercel.app/login` with that
   email + password. `/admin` now opens; `/dashboard/showroom` opens
   for any signed-in user.

### Step 5 — Deploy

The next deploy picks everything up automatically: the app reads
Supabase first and falls back to the local JSON if a query errors or
returns empty, so the live site keeps showing the 2 cars / 140
showrooms even before the seed runs.

## Admin lockdown plan (what changed in code)

- `src/middleware.ts` protects `/admin` (admin roles only) and
  `/dashboard/*` (any signed-in user). Unauthenticated visits redirect
  to `/login?next=<path>`; a signed-in non-admin gets
  `/login?error=not-admin`.
- `/admin` and `/dashboard/showroom` also check the session + role
  server-side (defence in depth) and redirect to `/login` if the check
  fails.
- `/login` is an email/password Supabase Auth page. No public sign-up,
  no user is created by the code.
- Until the first admin exists, `/admin` redirects to `/login` and the
  login page explains that sign-in is not set up yet if env vars are
  missing.

## What this unlocks next (not built yet)

- Admin writes (approve/reject/feature, moderation queues) against the
  real tables, audit-log persistence, inquiry storage.
- Bidding UI on top of `place_bid()` + Realtime + the scheduled closer
  (`close_auction()` needs a pg_cron / Vercel cron caller — not wired yet).
- Server-triggered sheet sync writing `sheet_sync_runs` /
  `sheet_sync_records` (service-role only).
- Supabase Storage for vehicle/showroom photos (the seed's
  `vehicle_images.storage_path` currently points at the site's public
  paths; move to Storage buckets when the upload flow is built).

## Custom domain — later (do NOT apply now)

kz will use a custom domain later. When he is ready:

1. Buy / confirm the domain (kz owns `postharvest.space`, but that is
   **on hold — do not use it** for this project; use a new domain he
   chooses).
2. Vercel dashboard → project `kazi-motors-app` → Settings → Domains →
   add the domain.
3. Vercel will show the DNS values to set at the registrar. For an apex
   domain it is an `A` record to `76.76.21.21`; for a `www` subdomain it
   is a `CNAME` to `cname.vercel-dns.com`. Use exactly the values Vercel
   shows at the time — they are the source of truth, not this doc.
4. Set the same records at the registrar (Spaceship for kz's domains),
   wait for DNS to propagate, then set `NEXT_PUBLIC_SITE_URL` in Vercel
   to `https://<the new domain>` and redeploy so sitemap/canonicals use
   it.
5. Do not change `robots.txt` by hand — it points at the sitemap on the
   Vercel URL until the domain lands; update it with the new domain in
   the same change as step 4.
