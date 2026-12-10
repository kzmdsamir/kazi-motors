import Link from "next/link";
import type { Auction } from "@/lib/types";
import { formatBDT } from "@/lib/format";
import { AuctionCountdown } from "./AuctionCountdown";

const STATUS: Record<Auction["status"], { label: string; cls: string }> = {
  live: { label: "Live", cls: "border-crimson/50 bg-crimson/10 text-crimson" },
  ending_soon: {
    label: "Ending soon",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  scheduled: { label: "Scheduled", cls: "border-subtle bg-elevated text-secondary" },
  sold: { label: "Sold", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  ended: { label: "Ended", cls: "border-subtle bg-elevated text-muted" },
};

export function AuctionCard({
  auction,
  photo,
  serverNow,
  winningBid,
}: {
  auction: Auction;
  photo: string | null;
  serverNow: string;
  winningBid?: number;
}) {
  const status = STATUS[auction.status];
  return (
    <Link
      href={`/auctions/${auction.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-subtle bg-surface transition hover:border-crimson/60"
    >
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-elevated">
        {photo ? (
          // Plain <img>: DB storage URLs are not known to next/image config.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt={auction.vehicleTitle}
            className="h-full w-full object-cover transition group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            Photos coming soon
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${status.cls}`}
        >
          {status.label}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-bold leading-snug">{auction.vehicleTitle}</p>
        {auction.showroomName ? (
          <p className="mt-0.5 text-xs text-muted">Via {auction.showroomName}</p>
        ) : null}
        <div className="mt-3 space-y-1 text-sm">
          {auction.status === "scheduled" ? (
            <AuctionCountdown
              target={auction.startsAt}
              serverNow={serverNow}
              label="Starts in"
              pastText="Starting…"
              className="text-secondary"
            />
          ) : auction.status === "sold" ? (
            <p className="font-mono font-bold text-emerald-300">
              {winningBid != null ? `Sold for ${formatBDT(winningBid)}` : "Sold"}
            </p>
          ) : auction.status === "ended" ? (
            <p className="text-muted">Ended — no sale</p>
          ) : (
            <AuctionCountdown
              target={auction.endsAt}
              serverNow={serverNow}
              label="Ends in"
              className={auction.status === "ending_soon" ? "text-amber-300" : "text-secondary"}
            />
          )}
          <p className="font-mono font-bold tabular-nums text-primary">
            {auction.currentBid != null
              ? `Current bid ${formatBDT(auction.currentBid)}`
              : `Starting ${formatBDT(auction.startingPrice)}`}
          </p>
          <p className="text-xs text-muted">
            {auction.bidCount} bid{auction.bidCount === 1 ? "" : "s"}
          </p>
        </div>
      </div>
    </Link>
  );
}
