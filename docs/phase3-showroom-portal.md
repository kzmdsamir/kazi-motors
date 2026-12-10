# Phase 3 — showroom portal and tenant RBAC

## Release boundary

Branch: `arena/ab444929-kazi-motors`, updated by fast-forward to merged Phase 2 commit `41d47fb`. Migration 0006 is a review-only file. The agent has NOT applied it to hosted Supabase, configured Vercel, sent invitations/emails/webhooks, or created production accounts/listings/inquiries. No connector writes or credential requests. Stop after Phase 3; Phase 4 is not implemented.

Owner-reported baseline: 140 public showrooms, 2 house-stock cars, 32 parts / 11 categories / 128 fitments; all 140 showrooms have zero tenant cars and no portal accounts. Inquiries and outbox were zero rows. This phase seeds **zero** memberships, invitations, accounts, listings or activity. Test fixtures exist only in isolated local PostgreSQL. Repository catalogue/photo counts remain 6 models, 0 real auctions, 9 Succeed photos and 0 Probox photos.

## Permission matrix

| Actor | Portal inventory / inbox | Showroom profile | Invitations / revocation | Global Users |
|---|---|---|---|---|
| Anonymous | None | None | None | None |
| Signed-in, no accepted membership | Only their pending invitations | None | Accept their own unexpired invitation | None |
| Active showroom staff | Assigned workspace only | Read only | No management | None |
| Active showroom owner | Assigned workspace only | Edit name, hours, private phone/address | No management | None |
| Administrator | Existing admin console | Existing admin console | Admin portal-access section | Still restricted |
| Super Administrator | Existing admin console | Existing admin console | Admin portal-access section | Existing guarded section |
| Suspended profile / revoked member | No tenant access | No tenant access | No acceptance for suspended profiles | Existing safeguards |

Workspace authority is an approved `showroom_members.member_role`, not a self-selected global profile role. Accepting an invitation does not change any global role. Multiple workspaces require separately approved memberships. Listed/verified showroom status is required for tenant access. Suspending a showroom removes access and its cars from the public vehicle view. Admins do not gain portal membership merely by opening a workspace URL; they use the existing admin console.

## Invitation / claim flow

1. Owner provisions an auth account using owner-controlled Supabase Auth tooling if it does not already exist. This phase deliberately adds no public signup or privileged auth-account provisioning endpoint.
2. Administrator opens `/admin/portal`, enters an existing showroom UUID and account/profile UUID, selects staff or owner, and confirms. Existing showroom edit URLs provide showroom UUIDs; account UUIDs come from owner-controlled Auth tooling. The Super-Administrator-only Users UI remains unchanged.
3. The invitation is saved, audited and valid for seven days. The UI explicitly says **no email has been sent**. Share `/dashboard/showroom` privately with the intended account through an approved channel.
4. The named account signs in, reviews its pending invitation and confirms acceptance. No bearer token or public claim-by-showroom form exists. SQL binds acceptance to `auth.uid()` and checks expiry, state, suspended profile and showroom availability, locking the invitation to prevent reuse.
5. Administrator can revoke pending invitations or active memberships. Membership revocation also revokes older pending invitations for that account/workspace; reapproval requires a new deliberate admin invitation. Expired pending invitations can be revoked before reinviting.

Revocation does not delete auth accounts, showroom data or audit records. There is no fake email/delivery success state.

## Portal functionality

`/dashboard/showroom` is dynamic and server authenticated. Workspace selection is checked against an active membership on every request/action. Forged workspace or edit IDs never fall back to another tenant's editable records. Inventory and inbox use explicit tenant filters plus SQL RLS, with 20 records/page. An unavailable query is labelled unavailable, not silently replaced by sample editable data.

Owners and staff can create/edit verified vehicle facts, publish, mark sold or archive; hide/sold changes require confirmation. Tenant IDs, ownership/provenance/private identifiers cannot be supplied through the vehicle RPC. Optimistic versions prevent lost edits. Unknown mileage/prices/specs remain blank, not invented. Vehicle locations are limited to the approved general location values; exact street addresses are private profile fields. Photo uploads/review remain with KZ MOTORS through the existing admin tools, explicitly labelled rather than exposing a nonworking portal upload button.

Inbox access is based on an immutable-at-submission tenant routing snapshot. Showroom enquiries route to that showroom; vehicle enquiries snapshot the vehicle's showroom. Moving a vehicle later does not expose its old inquiries to the new showroom. House-stock and general/parts/sell enquiries are not tenant inbox records. Members can update only the inquiry workflow, not buyer contacts, message or tenant routing. Public forms/outbox remain unchanged; saving is not delivery.

Owners can edit their showroom name/hours and private phone/exact address. Staff cannot edit the profile. Publication status, area, slug, ratings and images remain admin-managed. Public showroom views still exclude source/phone/address. Public vehicle view adds only a safe showroom slug to connect published inventory to storefronts and directory counts. No private account/contact field is added to public data. House-stock attribution stays KZ Motors; tenant listings say Via KZ Motors rather than falsely claiming house ownership. Public JSON/typed-catalogue fallback behaviour is preserved on database error or empty responses.

Privacy/terms describe invited showroom access to relevant enquiries and obligations. Login return paths are restricted to local admin/portal paths. All customer-facing contact remains the approved KZ MOTORS WhatsApp. Original car photos are unchanged and registration plates in photos remain permitted. No payment, checkout, tracking, auctions engine or Phase 4 feature added.

## Migration 0006 summary

`supabase/migrations/0006_showroom_portal.sql`:
- Transactional, **single-run** numbered migration following applied 0005. All policy drops use `IF EXISTS`; this does **not** make the entire file rerunnable. Do not reapply already recorded migrations. Duplicate object/column creation fails and rolls the transaction back; do not bypass errors piecemeal.
- Adds membership active/version fields and audit triggers; replaces membership helpers to enforce active, non-suspended, listed/verified scope.
- Replaces restrictive Phase 1/2 gates with tenant read gates. Revokes broad client privileges (including direct DML/TRUNCATE) on scoped business tables, then grants SELECT only. Writes are narrow security-definer RPCs with explicit membership/owner/admin checks, immutable tenant binding, field allowlists and version checks. Existing admin RPCs remain usable.
- Adds private invitations with RLS and audit/version triggers; admin invite/revoke and identity-bound acceptance RPCs. No business or account seed records.
- Adds inquiry routing snapshot and insert trigger; backfills existing rows from their linked showroom/vehicle without changing legacy lead tables. Replaces legacy inquiry policies with snapshot-based isolation.
- Adds scoped inventory/profile/workflow RPCs using existing validated-content/audit triggers. No hard-delete RPC/UI. New invitation RPCs explicitly revoke anonymous/public execution.
- Appends safe storefront slug to public vehicle view, filters suspended-showroom vehicles and requests a PostgREST schema reload.
- Applied 0001–0005 files, existing leads/error_queue/n8n schema, and photo assets remain unchanged.

## Verification — local, 2026-12-10

- `npm test`: **63 passed, 9 files** (54 existing + 8 server-action cases + 1 isolated multi-assertion tenant integration test).
- `npm run typecheck`: passed strict TypeScript.
- Ordinary `NEXT_TELEMETRY_DISABLED=1 npm run build`: passed, **159 generated pages**; portal is now dynamic. Existing metadataBase localhost warning and build's skipped-lint setting remain.
- Real Chromium production-server run at 390px and 1280px: **328 route checks**, zero non-200 final responses, zero page errors and horizontal overflow. Includes all 140 showroom pages, house-stock pages, `/admin/portal`, dashboard and forged workspace/edit query. Protected pages redirect anonymous users to login; final login HTTP 200 is not successful protected access.
- Browser language/theme, persisted watchlist/compare, parts enquiry list and business WhatsApp interactions passed at both widths.
- Local SQL test applies 0001–0006 and the seed under broad default grants, then checks zero initial tenants/invitations; Administrator invitations; wrong-account, expired and reused claim rejection; direct membership writes and TRUNCATE denial; scoped showroom/vehicle reads; public listing visibility; forged tenant/ownership rejection; stale-version conflict; cross-tenant update/inbox denial; owner-vs-staff profile permissions; inquiry workflow; private public-view columns; inquiry isolation after vehicle transfer; revocation, profile suspension and showroom suspension; audit entries; anonymous denial.
- Mocked server-action tests independently check membership/owner/admin guards, claim binding, invitation failure honesty, no fake sent email, invalid role/action rejection. They do not replace SQL RLS tests.
- Privacy scan: **8 known private patterns / 361 built and tracked files / 0 matching files** including staged new documentation/source. Original photos not OCR-scanned (plates explicitly allowed).
- `git diff --check`: passed. No project dependency or stack change. Prettier used only as a one-shot formatter.
- Evidence: `docs/phase3-evidence/`.

## Blocked / owner-controlled next

Hosted authenticated browser acceptance/edit/revocation and hosted Auth/Storage behaviour remain unverified; no production test accounts or writes were used to certify them. Local SQL tests use PGlite auth/storage mocks, not hosted Supabase Auth. Review/apply 0006 and deploy via the owner release process, then verify with approved nonproduction accounts/fixtures before onboarding real tenants. Do not claim a hosted end-to-end test from the anonymous browser run.

Webhook env is still unconfigured per owner report; this phase never changes it. Enquiries can save without delivery. There is no unattended retry scheduler added. Owner Users access remains Administrator with the existing honest Super-Administrator-only restriction. No lockout or role promotion performed.

After Phase 3 review/release verification, wait for explicit Phase 4 approval.
