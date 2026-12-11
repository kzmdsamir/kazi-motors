-- 0008_sheet_sync.sql — Phase 5 (server sheet sync support).
-- OWNER REVIEW ONLY: this file is delivered in the PR for owner-side
-- application. The agent never applies migrations to production.
--
-- Non-destructive and additive: no rows are deleted, no column values are
-- rewritten, no policy is loosened. All drops are conditional (IF EXISTS)
-- and the whole file is wrapped in begin/commit.
begin;

-- 1. Street address becomes optional. The server sheet sync must never
--    fabricate a street address to satisfy a NOT NULL constraint: the
--    sheet's Address column is private (read only to be discarded), so a
--    synced showroom stores NULL ("withheld"). Owner-entered addresses are
--    unaffected, and the public view never exposed this column.
alter table if exists public.showrooms alter column address drop not null;

-- 2. Honest sync provenance: which administrator triggered a run (a short
--    label — never a credential, key or token).
alter table if exists public.sheet_sync_runs
  add column if not exists initiated_by text;

-- 3. Per-run record lookup index for sheet_sync_records. The foreign key
--    to sheet_sync_runs has ON DELETE CASCADE and PostgreSQL does not
--    index FK columns automatically; drop-then-create keeps re-application
--    convergent on the current definition.
drop index if exists sheet_sync_records_run_idx;
create index sheet_sync_records_run_idx
  on public.sheet_sync_records (run_id);

-- 4. Sync history is administrator-only data (row policies from 0003):
--    strip any public/anon standing grant, grant read to signed-in users
--    whose policies already restrict rows to administrators.
revoke all on public.sheet_sync_runs from public, anon;
revoke all on public.sheet_sync_records from public, anon;
grant select on public.sheet_sync_runs, public.sheet_sync_records to authenticated;

commit;
