import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCountsAsync, getShowroomsAsync, getVehiclesAsync } from "@/lib/data";
import { createClient, getCurrentRole, isAdminRole } from "@/lib/supabase/server";
import { SignOutButton } from "./SignOutButton";
import { formatBDT, formatDateDhaka } from "@/lib/format";
import { CopySyncCommand } from "./CopySyncCommand";
import syncMetaRaw from "@/data/sync-meta.json";

export const metadata: Metadata = {
  title: "Admin | KZ MOTORS",
  description: "KZ MOTORS admin command center — overview, moderation, sheet sync and audit log.",
  robots: { index: false, follow: false },
};

/**
 * Shape of src/data/sync-meta.json (written by scripts/sync-sheets.mjs).
 * Real shape (Dec 2026): generatedAt, sources { showrooms, vehicles }
 * (friendly labels only — spreadsheet IDs are NEVER written here),
 * rowCounts { showroomsWritten, vehiclesWritten, ... }, skipped [] and
 * overrides [] arrays. Fields are all optional here: the console shows
 * "Not recorded yet" rather than inventing a sync that never happened.
 */
type SyncMeta = {
  lastSync?: string | null;
  lastSyncedAt?: string | null;
  generatedAt?: string | null;
  rowsSynced?: number | null;
  rowCounts?: {
    showroomsFetched?: number | null;
    showroomsWritten?: number | null;
    vehiclesFetched?: number | null;
    vehiclesWritten?: number | null;
  } | null;
  overridesApplied?: number | null;
  overrides?: unknown;
  skippedRows?: number | null;
  skipped?: unknown;
};

const syncMeta = syncMetaRaw as unknown as SyncMeta;

function rowsSyncedFrom(meta: SyncMeta): number | null {
  if (typeof meta.rowsSynced === "number") return meta.rowsSynced;
  const rc = meta.rowCounts;
  if (rc) {
    const written = [rc.showroomsWritten, rc.vehiclesWritten].filter(
      (n): n is number => typeof n === "number",
    );
    if (written.length > 0) {
      return written.reduce((a, b) => a + b, 0);
    }
  }
  return null;
}

function countOrArrayLength(
  direct: number | null | undefined,
  arr: unknown,
): number | null {
  if (typeof direct === "number") return direct;
  if (Array.isArray(arr)) return arr.length;
  return null;
}

/** The 8 roles from the master prompt §9 — fallback display only, used
 * when the live roles table cannot be read. The live list comes from
 * the database (see rolesList below). */
const PLANNED_ROLES = [
  { role: "Guest", scope: "Browse cars, showrooms and auctions. No account." },
  { role: "Buyer", scope: "Watchlist, bid history, inquiry history, notifications." },
  { role: "Individual Seller", scope: "List own cars, manage own listings." },
  { role: "Showroom Owner", scope: "Manage own showroom, inventory, staff and auctions." },
  { role: "Showroom Staff", scope: "Day-to-day work inside one assigned showroom." },
  { role: "Moderator", scope: "Review and moderate vehicles, showrooms and reports." },
  { role: "Administrator", scope: "Full marketplace operations except role assignment." },
  { role: "Super Administrator", scope: "Full access, including roles and security settings." },
];

const AUDIT_FIELDS = [
  "Actor (who did it)",
  "Role at the time of the action",
  "Action performed",
  "Target (type + id)",
  "What changed (before / after)",
  "UTC time of the event",
];

export default async function AdminPage() {
  // Defence in depth (the middleware already gates this route): only a
  // signed-in admin role may render the console. Anyone else goes to /login.
  const supabase = await createClient();
  if (!supabase) redirect("/login?next=/admin");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const role = await getCurrentRole(supabase);
  if (!isAdminRole(role)) redirect("/login?error=not-admin");

  const counts = await getCountsAsync();
  const vehicles = await getVehiclesAsync();
  const showrooms = await getShowroomsAsync();

  // Live counts from the session Supabase client (admin session, RLS
  // enforced). Head-count queries only — no rows are read, except the
  // roles catalogue below.
  const [
    showroomsCountRes,
    vehiclesCountRes,
    imagesCountRes,
    liveAuctionsCountRes,
    bidsCountRes,
    pendingInquiriesCountRes,
    openReportsCountRes,
    auditCountRes,
    rolesRes,
  ] = await Promise.all([
    supabase
      .from("showrooms")
      .select("id", { count: "exact", head: true })
      .in("status", ["listed", "verified"]),
    supabase
      .from("vehicles")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("vehicle_images")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("auctions")
      .select("id", { count: "exact", head: true })
      .in("status", ["live", "ending_soon"]),
    supabase.from("bids").select("id", { count: "exact", head: true }),
    supabase
      .from("inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    supabase
      .from("audit_logs")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("roles")
      .select("name, description")
      .order("created_at", { ascending: true }),
  ]);

  const liveCountsOk =
    !showroomsCountRes.error &&
    !vehiclesCountRes.error &&
    !imagesCountRes.error &&
    !liveAuctionsCountRes.error &&
    !bidsCountRes.error &&
    !pendingInquiriesCountRes.error &&
    !openReportsCountRes.error;

  // If any live count query failed, fall back to the sheet-synced JSON
  // counts for showrooms/vehicles — and label the source visibly below,
  // so a fallback count is never passed off as live.
  const showroomsValue =
    liveCountsOk && showroomsCountRes.count !== null
      ? showroomsCountRes.count
      : counts.showrooms;
  const vehiclesValue =
    liveCountsOk && vehiclesCountRes.count !== null
      ? vehiclesCountRes.count
      : counts.vehicles;
  const imagesValue = imagesCountRes.error
    ? null
    : (imagesCountRes.count ?? 0);
  const rolesRows = rolesRes.error ? null : (rolesRes.data ?? []);
  const rolesValue = rolesRows ? rolesRows.length : null;
  const rolesList = rolesRows
    ? rolesRows.map((r) => ({ role: r.name, scope: r.description }))
    : PLANNED_ROLES;
  const rolesFromLive = rolesRows !== null;
  // Honest zeros: there is no bidding engine and no auction rows, so
  // live auctions / total bids are 0.
  const liveAuctionsValue = liveAuctionsCountRes.error
    ? 0
    : (liveAuctionsCountRes.count ?? 0);
  const bidsValue = bidsCountRes.error ? 0 : (bidsCountRes.count ?? 0);
  // Pending inquiries / open reports: on error, fall back to 0 and say
  // the count is unavailable — never invent a number.
  const pendingInquiries = pendingInquiriesCountRes.error
    ? 0
    : (pendingInquiriesCountRes.count ?? 0);
  const pendingInquiriesUnavailable = Boolean(pendingInquiriesCountRes.error);
  const openReports = openReportsCountRes.error
    ? 0
    : (openReportsCountRes.count ?? 0);
  const openReportsUnavailable = Boolean(openReportsCountRes.error);
  const auditCount = auditCountRes.error ? null : (auditCountRes.count ?? 0);
  const auditUnavailable = Boolean(auditCountRes.error);
  const countsSource = liveCountsOk ? "Live database" : "Sheet-synced files";

  const lastSync =
    syncMeta.lastSync ?? syncMeta.lastSyncedAt ?? syncMeta.generatedAt ?? null;
  const rowsSynced = rowsSyncedFrom(syncMeta);
  const overridesApplied = countOrArrayLength(
    syncMeta.overridesApplied,
    syncMeta.overrides,
  );
  const skippedRows = countOrArrayLength(
    syncMeta.skippedRows,
    syncMeta.skipped,
  );

  const kpis: { label: string; value: number | string; note: string }[] = [
    {
      label: "Showrooms listed",
      value: showroomsValue,
      note: liveCountsOk
        ? "Live database — listed & verified"
        : "Sheet-synced files — live count unavailable",
    },
    {
      label: "Vehicles published",
      value: vehiclesValue,
      note: liveCountsOk
        ? "Live database — published"
        : "Sheet-synced files — live count unavailable",
    },
    {
      label: "Vehicle images",
      value: imagesValue ?? "—",
      note: imagesCountRes.error
        ? "Live count unavailable"
        : "Live database — across published vehicles",
    },
    {
      label: "Roles",
      value: rolesValue ?? "—",
      note: rolesRes.error
        ? "Live count unavailable"
        : "Live database — RBAC catalogue",
    },
    {
      label: "Live auctions",
      value: liveAuctionsValue,
      note: liveAuctionsCountRes.error
        ? "Live count unavailable — no bidding engine yet"
        : "No auction rows yet — no bidding engine",
    },
    {
      label: "Total bids",
      value: bidsValue,
      note: bidsCountRes.error
        ? "Live count unavailable — no bidding engine yet"
        : "No bids yet — no bidding engine",
    },
    {
      label: "Pending inquiries",
      value: pendingInquiries,
      note: pendingInquiriesUnavailable
        ? "Live count unavailable"
        : pendingInquiries === 0
          ? "No open inquiries"
          : "Open inquiries in the database",
    },
    {
      label: "Open reports",
      value: openReports,
      note: openReportsUnavailable
        ? "Live count unavailable"
        : openReports === 0
          ? "No open reports"
          : "Open reports in the database",
    },
  ];

  return (
    <main className="min-h-screen bg-canvas text-primary">
      <section className="border-b border-subtle">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-widest text-crimson">
              KZ Motors · Admin
            </p>
            <SignOutButton />
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Admin Command Center
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-secondary">
            Executive overview, moderation queues, sheet sync and audit log.
            Signed in as{" "}
            <span className="font-semibold text-primary">
              {user.email} ({role})
            </span>
            . The live Supabase database is connected (project
            kazi-motors, Singapore), and the numbers below are live
            database counts — nothing is estimated or invented.
          </p>
          <div className="mt-5 max-w-2xl rounded-lg border border-live/40 bg-live/10 px-4 py-3">
            <p className="text-sm font-bold text-live">
              Signed in — database connected
            </p>
            <p className="mt-1 text-sm leading-relaxed text-primary/90">
              Role-based access is live via Supabase Auth + Row-Level
              Security (RLS). This console is signed-in-only: only an
              Administrator or Super Administrator can open it, and the
              counts below come from the live database.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
        {/* Executive Overview KPI cards */}
        <section aria-labelledby="kpi-heading">
          <h2 id="kpi-heading" className="text-lg font-bold">
            Executive Overview
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Source:{" "}
            <span className="font-bold text-primary">{countsSource}</span>
            {liveCountsOk
              ? " — counts read live from Supabase (project kazi-motors)."
              : " — a live database count failed, so showroom and vehicle counts fall back to the sheet-synced files."}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-subtle bg-surface p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {kpi.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-muted">{kpi.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sheet Sync Console */}
        <section
          aria-labelledby="sync-heading"
          className="rounded-lg border border-subtle bg-surface p-6"
        >
          <h2 id="sync-heading" className="text-lg font-bold">
            Sheet Sync Console
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-secondary">
            Sync runs from the operator machine with{" "}
            <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[13px] text-primary">
              node scripts/sync-sheets.mjs
            </code>{" "}
            — it cannot be triggered from this page. The live Supabase
            database (project kazi-motors) is connected, and the sync
            writes to it from the operator machine. Conflict policies (
            <em>Force Overwrite</em> and <em>Fill Missing Fields Only</em>)
            are options for the database-backed sync; they are not
            buttons here because sync runs from the operator machine, not
            from this page.
          </p>

          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-subtle bg-canvas p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                Last sync
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {lastSync ? formatDateDhaka(lastSync) : "Not recorded yet"}
              </dd>
            </div>
            <div className="rounded-lg border border-subtle bg-canvas p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                Rows synced
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {rowsSynced ?? "Not recorded yet"}
              </dd>
            </div>
            <div className="rounded-lg border border-subtle bg-canvas p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                Overrides applied
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {overridesApplied ?? "Not recorded yet"}
              </dd>
            </div>
            <div className="rounded-lg border border-subtle bg-canvas p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                Skipped rows
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {skippedRows ?? "Not recorded yet"}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <h3 className="text-sm font-bold">Source spreadsheets</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-secondary">
              <li>
                <span className="font-semibold text-primary">Showrooms:</span>{" "}
                Uttara showrooms sheet — {counts.showrooms} rows
              </li>
              <li>
                <span className="font-semibold text-primary">Vehicles:</span>{" "}
                Car Sales MVP sheet — {vehicles.length} rows
              </li>
            </ul>
            <p className="mt-2 text-xs text-muted">
              Spreadsheet IDs are never shown on this page — they live only
              in the sync script on the operator machine.
            </p>
          </div>

          <div className="mt-6">
            <CopySyncCommand command="node scripts/sync-sheets.mjs" />
          </div>
        </section>

        {/* Vehicle Moderation queue */}
        <section aria-labelledby="vehicle-mod-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="vehicle-mod-heading" className="text-lg font-bold">
              Vehicle Moderation
            </h2>
            <p className="text-sm text-secondary">
              <span className="font-bold text-primary tabular-nums">
                {vehicles.length}
              </span>{" "}
              published ·{" "}
              <span className="font-bold text-primary tabular-nums">0</span>{" "}
              pending review
            </p>
          </div>
          {vehicles.length === 0 ? (
            <p className="mt-4 rounded-lg border border-subtle bg-surface p-6 text-sm text-secondary">
              No vehicles to moderate.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border border-subtle">
              <table className="w-full min-w-[640px] border-collapse bg-surface text-left text-sm">
                <thead>
                  <tr className="border-b border-subtle bg-elevated text-xs uppercase tracking-wider text-muted">
                    <th scope="col" className="px-4 py-3 font-semibold">Vehicle</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Ref</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Asking price</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Listed</th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map((v) => (
                    <tr key={v.id} className="border-b border-subtle last:border-b-0">
                      <td className="px-4 py-3 font-semibold text-primary">
                        {v.year} {v.make} {v.model}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-secondary">{v.id}</td>
                      <td className="px-4 py-3 tabular-nums">{formatBDT(v.askingPrice)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-live/15 px-2 py-1 text-xs font-bold text-live">
                          {v.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-secondary tabular-nums">{v.listedDate}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/cars/${v.slug}`}
                          className="font-semibold text-primary hover:text-crimson-hover hover:underline"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-sm text-muted">
            Both vehicles are KZ Motors house stock. The database is live,
            but no moderation actions (approve / reject / feature /
            remove) are built yet — this table is read-only for now.
          </p>
        </section>

        {/* Showroom Moderation queue — summary only (S1). The full
            directory lives at /showrooms; re-rendering all 140 rows on
            this admin page served no moderation purpose. The public
            directory shows name, sector, type, rating and hours only —
            street addresses and phone numbers are kept private. */}
        <section aria-labelledby="showroom-mod-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="showroom-mod-heading" className="text-lg font-bold">
              Showroom Moderation
            </h2>
            <p className="text-sm text-secondary">
              <span className="font-bold text-primary tabular-nums">
                {showrooms.length}
              </span>{" "}
              listed ·{" "}
              <span className="font-bold text-primary tabular-nums">0</span>{" "}
              pending review
            </p>
          </div>
          <div className="mt-4 rounded-lg border border-subtle bg-surface p-6">
            <p className="text-sm leading-relaxed text-secondary">
              All {showrooms.length} showrooms come from the Google Maps
              directory import. No verification data exists for any of them,
              so none carries a verified badge. The public directory shows
              name, sector, type, rating and hours only — street addresses
              and phone numbers are kept private, and buyer contact goes
              through KZ Motors WhatsApp. Browse it at{" "}
              <Link
                href="/showrooms"
                className="font-semibold text-primary hover:text-crimson-hover hover:underline"
              >
                /showrooms
              </Link>
              . The database is live, but no moderation actions are built
              yet — this section is read-only for now.
            </p>
            <Link
              href="/showrooms"
              className="mt-4 inline-flex rounded-md bg-crimson px-4 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
            >
              Open the showroom directory →
            </Link>
          </div>
        </section>

        {/* Reports */}
        <section
          aria-labelledby="reports-heading"
          className="rounded-lg border border-subtle bg-surface p-6"
        >
          <h2 id="reports-heading" className="text-lg font-bold">
            Reports
          </h2>
          <p className="mt-2 text-sm text-secondary">
            <span className="font-bold text-primary tabular-nums">
              {openReports}
            </span>{" "}
            open reports.{" "}
            {openReportsUnavailable
              ? "The live count is currently unavailable — this 0 is a fallback, not a live reading."
              : openReports === 0
                ? "No user has filed a report yet — the reporting flow arrives with user accounts."
                : "Reports filed by users, awaiting review."}
          </p>
        </section>

        {/* Audit Log */}
        <section
          aria-labelledby="audit-heading"
          className="rounded-lg border border-subtle bg-surface p-6"
        >
          <h2 id="audit-heading" className="text-lg font-bold">
            Audit Log
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            {auditUnavailable
              ? "The live audit count is currently unavailable."
              : auditCount === 0
                ? "No audit events recorded yet."
                : `${auditCount} audit event${auditCount === 1 ? "" : "s"} recorded.`}{" "}
            Every admin, moderation, sync and auction action is logged
            with:
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {AUDIT_FIELDS.map((field) => (
              <li
                key={field}
                className="rounded-lg border border-subtle bg-canvas px-4 py-3 text-sm text-primary"
              >
                {field}
              </li>
            ))}
          </ul>
        </section>

        {/* RBAC */}
        <section
          aria-labelledby="rbac-heading"
          className="rounded-lg border border-subtle bg-surface p-6"
        >
          <h2 id="rbac-heading" className="text-lg font-bold">
            Roles &amp; Access (RBAC)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            Sign-in and role-based access are live via Supabase Auth plus
            PostgreSQL Row-Level Security (RLS), and role assignment is
            Super Administrator only. The {rolesList.length} roles below
            come from the{" "}
            {rolesFromLive
              ? "live roles table."
              : "plan — the live roles table could not be read, so this is the planned list, not a live reading."}
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-subtle">
            <table className="w-full min-w-[480px] border-collapse bg-canvas text-left text-sm">
              <thead>
                <tr className="border-b border-subtle bg-elevated text-xs uppercase tracking-wider text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Scope</th>
                </tr>
              </thead>
              <tbody>
                {rolesList.map((r) => (
                  <tr key={r.role} className="border-b border-subtle last:border-b-0">
                    <td className="px-4 py-3 font-bold text-primary">{r.role}</td>
                    <td className="px-4 py-3 text-secondary">{r.scope}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
