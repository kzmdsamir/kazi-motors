import { requireAdmin } from "@/lib/server/authorization";
import { AuctionCloser } from "@/components/admin/AuctionCloser";
import { AuctionCreateForm } from "@/components/admin/AuctionCreateForm";
import { AuctionRowActions } from "@/components/admin/AuctionRowActions";
import { formatBDT, formatTimestampDhaka } from "@/lib/format";
import Link from "next/link";

export const dynamic = "force-dynamic";

const STATUS_CLS: Record<string, string> = {
  scheduled: "border-subtle bg-elevated text-secondary",
  live: "border-crimson/50 bg-crimson/10 text-crimson",
  ending_soon: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  sold: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  ended: "border-subtle bg-elevated text-muted",
  cancelled: "border-subtle bg-elevated text-muted line-through",
  draft: "border-subtle bg-elevated text-muted",
  pending: "border-subtle bg-elevated text-muted",
};

/**
 * Admin auction management: create/schedule/reschedule/cancel with
 * transactional audit, plus the explicit closer run. Reserve prices are
 * shown here only — they never leave the admin boundary.
 */
export default async function AdminAuctions({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { db } = await requireAdmin();
  const params = await searchParams;
  const page = Math.min(10000, Math.max(1, parseInt(params.page || "1") || 1));

  const [list, vehicles] = await Promise.all([
    db
      .from("auctions")
      .select(
        "id,status,starting_price,reserve_price,min_increment,current_highest_bid,bid_count,starts_at,ends_at,vehicles(make,model,year,slug)",
        { count: "exact" },
      )
      .order("starts_at", { ascending: false })
      .range((page - 1) * 20, page * 20 - 1),
    db
      .from("vehicles")
      .select("id,make,model,year,status")
      .eq("status", "published")
      .order("year", { ascending: false })
      .limit(200),
  ]);
  const total = list.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / 20));
  const rows =
    list.data?.map((a) => {
      const v = Array.isArray(a.vehicles) ? a.vehicles[0] : a.vehicles;
      return {
        ...a,
        title: v ? `${v.year} ${v.make} ${v.model}` : "Vehicle",
      };
    }) ?? [];

  return (
    <>
      <h1 className="text-3xl font-bold">Auctions</h1>
      <p className="mt-3 text-secondary">
        Administrator and Super Administrator management. Every create,
        reschedule, cancel and close writes an audit entry. Nothing is ever
        hard-deleted. Reserve prices stay inside this admin surface and the
        private database — the public views never expose them.
      </p>
      <div className="mt-5">
        <AuctionCloser />
      </div>

      <h2 className="mt-8 text-xl font-bold">Schedule an auction</h2>
      {vehicles.error || !vehicles.data?.length ? (
        <p role="alert" className="mt-3 text-sm text-secondary">
          {vehicles.error
            ? "Vehicle list unavailable — check migration 0007 and permissions."
            : "No published vehicles are available to auction."}
        </p>
      ) : (
        <AuctionCreateForm
          vehicles={vehicles.data.map((v) => ({
            id: v.id,
            year: v.year,
            make: v.make,
            model: v.model,
          }))}
        />
      )}

      <div className="mt-8 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold">All auctions</h2>
        <p className="text-sm text-secondary tabular-nums">
          {total} total · page {page} of {pages}
        </p>
      </div>
      {list.error ? (
        <p role="alert" className="mt-4">
          Auctions unavailable — review migration 0007 and permissions.
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-secondary">
          No auctions yet. Nothing is scheduled — create the first real
          auction above; no sample data exists.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {rows.map((a) => (
            <article
              key={a.id}
              className="grid gap-4 rounded-lg border border-subtle bg-surface p-4 lg:grid-cols-[1fr_260px]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${STATUS_CLS[a.status] ?? STATUS_CLS.draft}`}
                  >
                    {a.status}
                  </span>
                  <Link
                    href={`/auctions/${a.id}`}
                    className="font-bold underline-offset-2 hover:underline"
                  >
                    {a.title}
                  </Link>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-muted">Starts</dt>
                    <dd>{formatTimestampDhaka(a.starts_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Ends</dt>
                    <dd>{formatTimestampDhaka(a.ends_at)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Starting</dt>
                    <dd className="font-mono">{formatBDT(a.starting_price)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Reserve (private)</dt>
                    <dd className="font-mono">
                      {a.reserve_price != null
                        ? formatBDT(a.reserve_price)
                        : "No reserve"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Highest bid</dt>
                    <dd className="font-mono">
                      {a.current_highest_bid != null
                        ? formatBDT(a.current_highest_bid)
                        : "No bids"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Bids</dt>
                    <dd className="font-mono tabular-nums">{a.bid_count}</dd>
                  </div>
                </dl>
              </div>
              <AuctionRowActions
                id={a.id}
                startsAt={a.starts_at}
                endsAt={a.ends_at}
              />
            </article>
          ))}
          {pages > 1 ? (
            <nav className="flex gap-3 text-sm">
              {page > 1 ? (
                <Link href={`/admin/auctions?page=${page - 1}`}>
                  ← Previous
                </Link>
              ) : null}
              {page < pages ? (
                <Link href={`/admin/auctions?page=${page + 1}`}>Next →</Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      )}
    </>
  );
}
