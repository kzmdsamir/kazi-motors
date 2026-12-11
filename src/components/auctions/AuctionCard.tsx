import Link from "next/link";
import type { Auction } from "@/lib/types";
import { formatBDT } from "@/lib/format";
import { AuctionCountdown } from "./AuctionCountdown";
import { T } from "@/components/T";

const STATUS: Record<
  Auction["status"],
  { label: string; labelBn: string; cls: string }
> = {
  live: { label: "Live", labelBn: "লাইভ", cls: "border-crimson/50 bg-crimson/10 text-crimson" },
  ending_soon: {
    label: "Ending soon",
    labelBn: "শেষ হওয়ার উপর",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  scheduled: { label: "Scheduled", labelBn: "নির্ধারিত", cls: "border-subtle bg-elevated text-secondary" },
  sold: { label: "Sold", labelBn: "বিক্রিত", cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" },
  ended: { label: "Ended", labelBn: "শেষ", cls: "border-subtle bg-elevated text-muted" },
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
            <T en="Photos coming soon" bn="ছবি শীঘ্রই আসবে" />
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${status.cls}`}
        >
          <T en={status.label} bn={status.labelBn} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-bold leading-snug">{auction.vehicleTitle}</p>
        {auction.showroomName ? (
          <p className="mt-0.5 text-xs text-muted"><T en="Via" bn="মাধ্যমে" /> {auction.showroomName}</p>
        ) : null}
        <div className="mt-3 space-y-1 text-sm">
          {auction.status === "scheduled" ? (
            <AuctionCountdown
              target={auction.startsAt}
              serverNow={serverNow}
              label={<T en="Starts in" bn="শুরু হবে" />}
              pastText={<T en="Starting…" bn="শুরু হচ্ছে…" />}
              className="text-secondary"
            />
          ) : auction.status === "sold" ? (
            <p className="font-mono font-bold text-emerald-300">
              {winningBid != null ? (
                <T en={`Sold for ${formatBDT(winningBid)}`} bn={`${formatBDT(winningBid)}-এ বিক্রি`} />
              ) : (
                <T en="Sold" bn="বিক্রিত" />
              )}
            </p>
          ) : auction.status === "ended" ? (
            <p className="text-muted"><T en="Ended — no sale" bn="শেষ — বিক্রি হয়নি" /></p>
          ) : (
            <AuctionCountdown
              target={auction.endsAt}
              serverNow={serverNow}
              label={<T en="Ends in" bn="শেষ হবে" />}
              className={auction.status === "ending_soon" ? "text-amber-300" : "text-secondary"}
            />
          )}
          <p className="font-mono font-bold tabular-nums text-primary">
            {auction.currentBid != null ? (
              <T en={`Current bid ${formatBDT(auction.currentBid)}`} bn={`বর্তমান বিড ${formatBDT(auction.currentBid)}`} />
            ) : (
              <T en={`Starting ${formatBDT(auction.startingPrice)}`} bn={`শুরু ${formatBDT(auction.startingPrice)}`} />
            )}
          </p>
          <p className="text-xs text-muted">
            <T
              en={`${auction.bidCount} bid${auction.bidCount === 1 ? "" : "s"}`}
              bn={`${auction.bidCount} টি বিড`}
            />
          </p>
        </div>
      </div>
    </Link>
  );
}
