# Phase 1 — owner review / NOT applied to production

Branch: `arena/ab444929-kazi-motors`. No connectors, credential retrieval,
production migration, sync, deployment, DNS change or production data write.

## Changes and deployment ordering

Review `supabase/migrations/0004_backend_foundations.sql` in full. It wraps all
changes in one transaction. Existing migrations 0001–0003 are unchanged.
Apply only through the owner's normal reviewed process, first in staging.
This PR does **not** perform the application. Before 0004 is applied, the app
uses JSON fallback because the safe views do not yet exist. Therefore deploying
only this code does not fix the old database API exposure; owner application of
0004 is required to close that boundary. Public copy remains available either way.

Before applying, verify the live schema matches 0001–0003 and inspect duplicate
`vehicle_images(vehicle_id, storage_path)` pairs. The new unique index will
intentionally abort the transaction on duplicates; it never deletes duplicates.
Do not rerun an already-applied migration. `seed.sql` is separately rerunnable
AFTER 0004, but **not required** for an already-seeded production database.
It inserts missing rows only; it cannot overwrite manual edits or delete photos.
No existing private database values are deleted by this migration. They are
inaccessible through the safe public views.

## Exact 0004 summary

- Add `showrooms.image`, `image_alt`, `logo`, `logo_alt` (text, nullable).
- Revoke anonymous/PUBLIC base-table access to showrooms, vehicles, images,
  auctions, bids, auction events and winners; remove their public read policies.
- Create explicit-column, security-barrier, owner-executed `public_showrooms`,
  `public_vehicles`, `public_vehicle_images` views. Publication predicates are
  inside views; private contact, registration, ownership, provenance and notes
  columns are absent. Photo view excludes papers/engine categories.
- Redefine role/membership helpers to reject suspended profiles. Remove profile
  self-insert and broad self-update, grant only display-name/avatar update,
  and add a security-field update guard. Existing auth signup trigger stays.
- Add restrictive admin-only policies on vehicles, showrooms, vehicle images,
  memberships and auctions. These deliberately freeze tenant writes until the
  reviewed Phase 3 tenant policies exist. This also restricts base-table reads
  to administrators: public clients must use safe views.
- Revoke client execution of unfinished `place_bid` and `close_auction` routines;
  retain closer execution only for service_role (and database owner). No auction
  engine is activated or rewritten in this phase.
- Create RLS-enabled `part_categories`, `parts`, `part_fitments`, explicit read
  policies and admin-write policies. Seed exactly **11 / 32 / 128** from the
  existing typed catalogue, using `ON CONFLICT DO NOTHING`.
- Add atomic audit triggers for the six content tables and the three image
  buckets' storage-object insert/update/delete events. Audit contains actor,
  role, action, table, target key and changed column names, **not field values**.
- Add public-content pattern validation triggers to five content tables and
  a unique vehicle/image-path index (no deduplication deletion).
- Create three public-read/admin-write buckets: vehicle-images, showroom-images,
  part-images; MIME allowlist JPEG/PNG/WebP and 5 MB limit. The reserved parts
  bucket is not exposed in the parts catalogue; no part-photo feature exists.
- Add admin-only `admin_attach_image` RPC: validates target/path/alt metadata,
  verifies uploaded object, attaches image and audits in one DB transaction.
- Fill only the missing Syed Trading image from the existing real JSON source.

Security-barrier views intentionally execute with their migration owner's
privileges, not `security_invoker`, because base tables must stay private. Review
view ownership and explicit publication filters on the target Supabase instance.

## Server foundations

`src/lib/server/authorization.ts` verifies a current authenticated user, active
profile and administrator role. No service-role client/key is introduced.
`validation.ts` provides dependency-free text, UUID, upload and privacy-review
checks (including required owner-side `PRIVACY_DENYLIST_JSON`); PostgreSQL also validates new public text. `audit.ts` calls the atomic
image RPC. `storage.ts` verifies file signatures, decodes/re-encodes with sharp
(removing EXIF/GPS), limits size/pixels, generates a fresh path, and compensates
only its own new upload if row attachment fails. Never edits/deletes old photos.

Buckets are PUBLIC by requirement: an uploaded object can be read before the
attachment RPC completes. Only an active admin can upload, and the server action
requires explicit visual privacy-review confirmation **before** uploading. There
is no OCR/automatic plate detection. Public-bucket rollback is not an atomic
storage+Postgres transaction; a failed cleanup can leave an orphan, which must
be reviewed by the owner, not deleted indiscriminately.

Upload server action exists; photo-manager UI is Phase 2. New image paths resolve
to the configured Supabase origin and are allowlisted for next/image.
`getPartsAsync()` is the database-read foundation with typed fallback; the current
parts UI/cart still uses the typed catalogue until Phase 2 integrates live CRUD.

## Privacy and compatibility

- Plates removed from fallback JSON, public types, search and detail rendering;
  runtime allowlists also strip unexpected private keys and photo metadata.
- Four existing exterior photos have opaque privacy redactions; no AI/stock
  replacement, no invented photos. Nine real photos remain; Probox has none.
- Private literal comments/denylist values removed from current source. Existing
  Git history is NOT rewritten, nor are production/CDN cached assets purged.
- Sync still aborts on private content. It now requires owner-side environment
  configuration `SHOWROOMS_SHEET_ID`, `VEHICLES_SHEET_ID`, and a nonempty JSON
  array `PRIVACY_DENYLIST_JSON` for exact private identifiers/names. Do not put
  these values in this document, code or logs. No sync was run here.
- Free-text validation catches common identifier patterns; it is not a universal
  classifier for names/addresses. Human review is still required. The deferred
  address-bearing showroom name/slug is unchanged as explicitly instructed.
- WhatsApp contact is pinned to the sole approved business number; arbitrary
  environment overrides can no longer publish a personal contact.
- JSON fallback works on absent environment, missing views, errors, empty reads
  and thrown network failures. DB showroom images take priority over JSON.
- No application data writes or UI from Phase 2 were implemented.

## Verification

`npm test`: **31 tests passed** across four files: unit/privacy/upload/authorization plus isolated PGlite PostgreSQL
migration tests. PGlite creates mock auth/storage schemas, applies 0001–0004
(omitting only unavailable pgcrypto extension installation), and tests views,
RLS, audit and non-destructive seed reruns. Broad Supabase-like default grants are simulated; views are read-only even after accidental broad DML grants. It is **not** a live Supabase test.

`npm run typecheck`: passed.

Unmodified `npm run build`: blocked by sandbox network restriction to Google
Fonts (same baseline failure). An additional offline build passed using Next's
`NEXT_FONT_GOOGLE_MOCKED_RESPONSES` test hook with actual Inter/JetBrains Mono
WOFF2 files from temporary @fontsource packages. No font/config/source workaround
was committed. That build generated **159** static pages.

Headless Chromium/Playwright was installed temporarily under ignored `.cache/`.
A local production-server sweep checked **153 routes × 2 widths = 306 checks**
at 390px and 1280px, including all 140 showroom detail routes. Zero non-200
final responses, page exceptions, horizontal overflows or known plate-text
matches. Anonymous protected routes ended at login. Route evidence is in
`phase1-evidence/routes.json`. This is local offline-font verification, NOT a
production deployment or authenticated/storage integration check.

At both widths, additional real-browser interactions confirmed language/theme
persistence, watchlist saving, selecting both cars for comparison, adding a part
to the enquiry list, and the sole approved WhatsApp destination. A redacted-value
scan against eight baseline private identifiers/sheet IDs found **zero matches**
in the scanned tracked text and generated public build artifacts (259 files at
verification time). This is a known-value scan, not a claim to detect every
possible private name/address. Deferred name exception remains unchanged.

Dependencies: server-only (build-time server boundary), sharp (explicit direct
image re-encoding dependency), Vitest (unit tests), @electric-sql/pglite (isolated
PostgreSQL/RLS testing). No stack upgrade. Existing npm audit findings in
Next/PostCSS remain; no unauthorized major upgrade was attempted.

## Owner-side checks / next gate

Review SQL and PR. In staging, apply migration after duplicate/schema review;
verify actual Supabase grants, Storage and Realtime behavior, image upload/rollback,
current admin session and suspended-user denial. Run an ordinary production build
with Google Fonts reachable. Review redactions and storage bucket exposure.
No Phase 2 work starts until separately approved.
