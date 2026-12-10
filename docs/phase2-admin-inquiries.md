# Phase 2 — admin content and private inquiries

## Delivery boundary

Implemented on `arena/ab444929-kazi-motors`. Migration `0005_admin_inquiries.sql` is an owner-review file only; the agent has NOT applied it to hosted Supabase, changed Vercel configuration, sent webhooks, or written production data. Applied migrations 0001–0004 are unchanged. Stop before Phase 3.

## Implemented

- Guarded admin layout/dashboard and vehicles, showrooms, parts, homepage, inquiries, users, audit and sync sections. Server-side search/filter/pagination, validation, optimistic edit versions and SQL audit triggers. No fabricated admin statistics.
- Content editors for publication/archive, verified vehicle specs/paper dates/highlights, showroom directory/private contact fields, bilingual parts/fitments and hero/announcement content. Archive/hide and permission changes require confirmation. No business hard-delete UI; authenticated table DELETE grants revoked.
- Image manager uses existing verified uploads plus alt/category/order/visibility updates. Original car photos are untouched; registration plates in photos remain permitted. No substitute Probox photos.
- Private inquiry forms on vehicle/showroom details, parts catalogue and individual parts, and `/sell-your-car`. Same-origin bounded JSON POST, honeypot, Bangladesh phone validation, stable retry UUID, keyed IP/phone rate limits and atomic inquiry/outbox persistence. Save failure is never reported as success.
- Private inbox workflow, Super Administrator-only profile changes with self/last-active safeguards, outbox status/process/retry controls. Audit and sync history are read-only; no unsupported provisioning or sheet-sync button.
- Privacy/terms updated. `source` removed from public showroom view, runtime allowlist, JSON and subsequent seed generation. Private phone/address remain excluded from public views. All public contact links use the approved business WhatsApp.
- Existing JSON/typed catalogue fallbacks on unavailable/empty database preserved. Current fallback records: 140 showrooms, 2 cars, 32 parts, 11 categories, 128 fitments, 6 models, 0 auctions; 9 Succeed photos and 0 Probox photos. These are repository/previous owner-verified counts, NOT a fresh production query.

## Migration 0005 summary

Transactional additive migration recreates the safe showroom view without source, appends vehicle paper dates to the public vehicle view, adds bilingual homepage fields, active fitments/photo visibility and updated-at/audit triggers, restricted versioned admin RPCs, private inquiry fields/workflow, hashed rate-limit storage and a leased retryable delivery outbox. New tables have RLS; public/authenticated privileges are explicitly restricted. Legacy inquiry workflow is mapped without losing answered/closed meaning. Existing leads, error_queue and n8n schema/pipeline are untouched. No production migration or destructive business data deletion performed.

## Delivery contract — configuration gate

Server-only environment names: existing `SUPABASE_SERVICE_ROLE_KEY`, `N8N_INQUIRY_WEBHOOK_URL`, optional `N8N_INQUIRY_WEBHOOK_TOKEN`. No values belong in source, chat or browser bundles. An absent URL means **unconfigured**, not delivered. A valid HTTPS agreed endpoint and owner-approved receiving workflow are required before enabling. Do not reuse or alter the existing legacy lead form/pipeline without approval.

POST JSON includes `event_id`, `inquiry_id`, `buyer_name`, `buyer_phone`, `car`, `source` (`kz-website`), `notes`, `kind`, and nullable vehicle/showroom/part IDs. `Idempotency-Key` equals event_id. Optional bearer token is server-only. Receiver must deduplicate event_id: delivery is at least once, not exactly once. Redirects disallowed, timeout 8 seconds; response bodies/contacts/URL/token are not logged. A 2xx is treated as endpoint acceptance, not proof of downstream notifications.

Saved inquiry + outbox creation is atomic. Leases are 2 minutes, batches at most 5, at most 8 attempts with exponential backoff. Explicit failed-item retry resets it. Submission tries a best-effort send; admin can process due jobs. **There is no unattended scheduler in this phase**: waiting retries need a later submission or admin process action. Missing config leaves jobs pending. Hosted end-to-end delivery remains unverified.

Rate limits: accepted submissions per 15-minute bucket, IP 5/phone 3; HMAC keys rather than raw IP storage. Vercel trusted forwarding header only on Vercel; local environments share an IP bucket. No cleanup scheduler is added for rate-limit rows; owner should agree a retention/cleanup policy before sustained traffic.

## Verification (local, 2026-12-10)

- `npm test`: **54 passing / 7 files**. Includes isolated PGlite migration/seed tests, real SQL CRUD/archive/conflict/private-view/role/workflow/outbox/rate-limit checks, validation and mocked API route failure tests. No hosted credentials or writes.
- `npm run typecheck`: passed strict TypeScript.
- `NEXT_TELEMETRY_DISABLED=1 npm run build`: passed ordinary production build, 160 generated pages. Existing metadataBase localhost warning remains; lint is skipped by repository build configuration.
- Real Chromium, production server, 390px and 1280px: **324 route checks**, zero non-200 final responses, page errors or horizontal overflows. Includes all 140 showroom pages, both cars, public pages and all admin sections. Admin routes redirect anonymous users to login; a final 200 on login does NOT mean admin access was granted.
- Browser interactions: language/theme, persisted watchlist/compare, parts inquiry list and approved WhatsApp links passed at both widths.
- Browser inquiry UI: honest failure and saved states plus stable submission retry token passed at both widths with **mocked local responses**, not real saved hosted records.
- Privacy scan: 8 known private patterns, 305 built/tracked files, zero matching files (before adding documentation/evidence). Does not OCR photos; photo plates are explicitly permitted.
- `git diff --check`: passed. No new dependencies or stack upgrades.
- Evidence JSON in `docs/phase2-evidence/`.

## Not certified / owner review next

Authenticated browser CRUD and Supabase Storage against hosted integrations are not certified by PGlite or anonymous browser checks. Review 0005 and PR first; apply/deploy/configure only via owner-controlled release. Then verify real authenticated admin save/archive/upload/permissions and inquiry delivery using approved nonproduction fixtures. No secrets are requested. No automatic deployment, migration application, production write, scheduler, payment, analytics, account provisioning, or Phase 3 tenant workflow is included.
