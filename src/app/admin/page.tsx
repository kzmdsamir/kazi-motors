import type { Metadata } from "next";
import Link from "next/link";
import { getCounts, getShowrooms, getVehicles } from "@/lib/data";
import { formatBDT } from "@/lib/format";
import { CopySyncCommand } from "./CopySyncCommand";
import syncMetaRaw from "@/data/sync-meta.json";

export const metadata: Metadata = {
  title: "Admin | KZ MOTORS",
  description: "KZ MOTORS admin command center — overview, moderation, sheet sync and audit log.",
  robots: { index: false, follow: false },
};

/**
 * Shape of src/data/sync-meta.json (written by scripts/sync-sheets.mjs).
 * Real shape (2 Dec 2026): generatedAt, spreadsheetIds as an object map
 * { showrooms, vehicles }, rowCounts { showroomsWritten, vehiclesWritten,
 * ... }, skipped [] and overrides [] arrays. Fields are all optional here:
 * the console shows "Not recorded yet" rather than inventing a sync that
 * never happened.
 */
type SyncMeta = {
  lastSync?: string | null;
  lastSyncedAt?: string | null;
  generatedAt?: string | null;
  spreadsheetIds?: unknown;
  spreadsheets?: unknown;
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

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function spreadsheetIdsFrom(meta: SyncMeta): { label: string; id: string }[] {
  const direct = asStringArray(meta.spreadsheetIds);
  if (direct.length > 0) {
    return direct.map((id) => ({ label: "Spreadsheet", id }));
  }
  if (
    meta.spreadsheetIds &&
    typeof meta.spreadsheetIds === "object" &&
    !Array.isArray(meta.spreadsheetIds)
  ) {
    return Object.entries(meta.spreadsheetIds)
      .filter(([, v]) => typeof v === "string")
      .map(([label, id]) => ({ label, id: id as string }));
  }
  if (Array.isArray(meta.spreadsheets)) {
    return meta.spreadsheets
      .map((s) => {
        if (s && typeof s === "object" && "id" in s) {
          const id = (s as { id?: unknown }).id;
          return typeof id === "string" ? { label: "Spreadsheet", id } : null;
        }
        return null;
      })
      .filter((entry): entry is { label: string; id: string } => entry !== null);
  }
  return [];
}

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
  if (Array.isArray(meta.spreadsheets)) {
    const sum = meta.spreadsheets.reduce((acc, s) => {
      if (s && typeof s === "object" && "rowsSynced" in s) {
        const n = (s as { rowsSynced?: unknown }).rowsSynced;
        return acc + (typeof n === "number" ? n : 0);
      }
      return acc;
    }, 0);
    return sum;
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

/** The 8 roles from the master prompt §9 — planned only, not enforced yet. */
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
  const counts = getCounts();
  const vehicles = getVehicles();
  const showrooms = getShowrooms();

  // Honest zeros: no bidding engine and no inquiry system exist yet,
  // so there cannot be any bids or pending inquiries.
  const totalBids = 0;
  const pendingInquiries = 0;
  const openReports = 0;

  const lastSync =
    syncMeta.lastSync ?? syncMeta.lastSyncedAt ?? syncMeta.generatedAt ?? null;
  const spreadsheetIds = spreadsheetIdsFrom(syncMeta);
  const rowsSynced = rowsSyncedFrom(syncMeta);
  const overridesApplied = countOrArrayLength(
    syncMeta.overridesApplied,
    syncMeta.overrides,
  );
  const skippedRows = countOrArrayLength(
    syncMeta.skippedRows,
    syncMeta.skipped,
  );

  const kpis = [
    { label: "Showrooms listed", value: counts.showrooms, note: "From the Uttara directory" },
    { label: "Vehicles published", value: counts.vehicles, note: "KZ Motors house stock" },
    { label: "Live auctions", value: counts.liveAuctions, note: "No auction feed yet" },
    { label: "Total bids", value: totalBids, note: "No bidding engine yet" },
    { label: "Pending inquiries", value: pendingInquiries, note: "No inquiry system yet" },
    { label: "Open reports", value: openReports, note: "No reports filed" },
  ];

  return (
    <main className="min-h-screen bg-[#0B0D10] text-[#F8FAFC]">
      <section className="border-b border-[#262B35]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#E61E2A]">
            KZ Motors · Admin
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Admin Command Center
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9CA3AF]">
            Executive overview, moderation queues, sheet sync and audit log.
            This admin has no database connected yet, so every number below
            comes from the real sheet-synced data files — nothing is
            estimated or invented.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
        {/* Executive Overview KPI cards */}
        <section aria-labelledby="kpi-heading">
          <h2 id="kpi-heading" className="text-lg font-bold">
            Executive Overview
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-[#262B35] bg-[#13161B] p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  {kpi.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">{kpi.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sheet Sync Console */}
        <section
          aria-labelledby="sync-heading"
          className="rounded-lg border border-[#262B35] bg-[#13161B] p-6"
        >
          <h2 id="sync-heading" className="text-lg font-bold">
            Sheet Sync Console
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#9CA3AF]">
            Sync runs from the operator machine with{" "}
            <code className="rounded bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[13px] text-[#F8FAFC]">
              node scripts/sync-sheets.mjs
            </code>{" "}
            — it cannot be triggered from this page, because there is no
            database for it to write to yet. Conflict policies (
            <em>Force Overwrite</em> and <em>Fill Missing Fields Only</em>)
            are options for the future database-backed sync; they are not
            buttons here because there is nothing for them to act on.
          </p>

          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Last sync
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {lastSync ?? "Not recorded yet"}
              </dd>
            </div>
            <div className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Rows synced
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {rowsSynced ?? "Not recorded yet"}
              </dd>
            </div>
            <div className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Overrides applied
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {overridesApplied ?? "Not recorded yet"}
              </dd>
            </div>
            <div className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-4">
              <dt className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Skipped rows
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums">
                {skippedRows ?? "Not recorded yet"}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <h3 className="text-sm font-bold">Source spreadsheets</h3>
            {spreadsheetIds.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {spreadsheetIds.map((entry) => (
                  <li
                    key={entry.id}
                    className="text-[13px] text-[#9CA3AF]"
                  >
                    <span className="font-semibold text-[#F8FAFC]">
                      {entry.label}:
                    </span>{" "}
                    <span className="font-mono">{entry.id}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[#6B7280]">
                No spreadsheet IDs recorded in the sync metadata yet.
              </p>
            )}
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
            <p className="text-sm text-[#9CA3AF]">
              <span className="font-bold text-[#F8FAFC] tabular-nums">
                {vehicles.length}
              </span>{" "}
              published ·{" "}
              <span className="font-bold text-[#F8FAFC] tabular-nums">0</span>{" "}
              pending review
            </p>
          </div>
          {vehicles.length === 0 ? (
            <p className="mt-4 rounded-lg border border-[#262B35] bg-[#13161B] p-6 text-sm text-[#9CA3AF]">
              No vehicles to moderate.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border border-[#262B35]">
              <table className="w-full min-w-[640px] border-collapse bg-[#13161B] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#262B35] bg-[#1C2028] text-xs uppercase tracking-wider text-[#6B7280]">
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
                    <tr key={v.id} className="border-b border-[#262B35] last:border-b-0">
                      <td className="px-4 py-3 font-semibold text-[#F8FAFC]">
                        {v.year} {v.make} {v.model}
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-[#9CA3AF]">{v.id}</td>
                      <td className="px-4 py-3 tabular-nums">{formatBDT(v.askingPrice)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-[#10B981]/15 px-2 py-1 text-xs font-bold text-[#10B981]">
                          {v.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#9CA3AF] tabular-nums">{v.listedDate}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/cars/${v.slug}`}
                          className="font-semibold text-[#F8FAFC] hover:text-[#FF2E3B] hover:underline"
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
          <p className="mt-3 text-sm text-[#6B7280]">
            Both vehicles are KZ Motors house stock. Approval actions will
            appear here once the database-backed moderation queue is live.
          </p>
        </section>

        {/* Showroom Moderation queue */}
        <section aria-labelledby="showroom-mod-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="showroom-mod-heading" className="text-lg font-bold">
              Showroom Moderation
            </h2>
            <p className="text-sm text-[#9CA3AF]">
              <span className="font-bold text-[#F8FAFC] tabular-nums">
                {showrooms.length}
              </span>{" "}
              listed ·{" "}
              <span className="font-bold text-[#F8FAFC] tabular-nums">0</span>{" "}
              pending review
            </p>
          </div>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#262B35]">
            <table className="w-full min-w-[640px] border-collapse bg-[#13161B] text-left text-sm">
              <thead>
                <tr className="border-b border-[#262B35] bg-[#1C2028] text-xs uppercase tracking-wider text-[#6B7280]">
                  <th scope="col" className="px-4 py-3 font-semibold">Showroom</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Sector</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Phone</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {showrooms.map((s) => (
                  <tr key={s.slug} className="border-b border-[#262B35] last:border-b-0">
                    <td className="px-4 py-3 font-semibold text-[#F8FAFC]">{s.name}</td>
                    <td className="px-4 py-3 text-[#9CA3AF]">{s.sector}</td>
                    <td className="px-4 py-3 text-[#9CA3AF]">{s.type}</td>
                    <td className="px-4 py-3 text-[#9CA3AF] tabular-nums">{s.phone ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-[#10B981]/15 px-2 py-1 text-xs font-bold text-[#10B981]">
                        Listed
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/showrooms/${s.slug}`}
                        className="font-semibold text-[#F8FAFC] hover:text-[#FF2E3B] hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-[#6B7280]">
            All {showrooms.length} showrooms come from the Google Maps
            directory import. No verification data exists for any of them, so
            none carries a verified badge.
          </p>
        </section>

        {/* Reports */}
        <section
          aria-labelledby="reports-heading"
          className="rounded-lg border border-[#262B35] bg-[#13161B] p-6"
        >
          <h2 id="reports-heading" className="text-lg font-bold">
            Reports
          </h2>
          <p className="mt-2 text-sm text-[#9CA3AF]">
            <span className="font-bold text-[#F8FAFC] tabular-nums">
              {openReports}
            </span>{" "}
            open reports. No user has filed a report yet — the reporting
            flow arrives with user accounts.
          </p>
        </section>

        {/* Audit Log */}
        <section
          aria-labelledby="audit-heading"
          className="rounded-lg border border-[#262B35] bg-[#13161B] p-6"
        >
          <h2 id="audit-heading" className="text-lg font-bold">
            Audit Log
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
            Audit events are recorded once the database is connected — no
            events yet. Every admin, moderation, sync and auction action
            will be logged with:
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {AUDIT_FIELDS.map((field) => (
              <li
                key={field}
                className="rounded-lg border border-[#262B35] bg-[#0B0D10] px-4 py-3 text-sm text-[#F8FAFC]"
              >
                {field}
              </li>
            ))}
          </ul>
        </section>

        {/* RBAC */}
        <section
          aria-labelledby="rbac-heading"
          className="rounded-lg border border-[#262B35] bg-[#13161B] p-6"
        >
          <h2 id="rbac-heading" className="text-lg font-bold">
            Roles &amp; Access (RBAC)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
            Roles exist in the plan only. No accounts, sign-in or
            permissions exist yet — enforcement needs Supabase Auth plus
            PostgreSQL Row-Level Security (RLS), which are not connected.
            The 8 planned roles are:
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#262B35]">
            <table className="w-full min-w-[480px] border-collapse bg-[#0B0D10] text-left text-sm">
              <thead>
                <tr className="border-b border-[#262B35] bg-[#1C2028] text-xs uppercase tracking-wider text-[#6B7280]">
                  <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Planned scope</th>
                </tr>
              </thead>
              <tbody>
                {PLANNED_ROLES.map((r) => (
                  <tr key={r.role} className="border-b border-[#262B35] last:border-b-0">
                    <td className="px-4 py-3 font-bold text-[#F8FAFC]">{r.role}</td>
                    <td className="px-4 py-3 text-[#9CA3AF]">{r.scope}</td>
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
