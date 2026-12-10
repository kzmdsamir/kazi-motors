import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuctionByIdAsync, getVehicleBySlugAsync } from "@/lib/data";
import { formatBDT, formatTimestampDhaka } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { AuctionCountdown } from "@/components/auctions/AuctionCountdown";
import { AuctionBidForm } from "@/components/auctions/AuctionBidForm";
import { AuctionRealtime } from "@/components/auctions/AuctionRealtime";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const auction = await getAuctionByIdAsync(id);
  // notFound here (not only in the page) so missing auctions answer 404
  // instead of a soft-404 with a 200 status.
  if (!auction) notFound();
  return {
    title: `${auction.vehicleTitle} Auction | KZ MOTORS`,
    description: `Live auction for a ${auction.vehicleTitle} on KZ MOTORS — real bids, server-synced countdown, WhatsApp settlement.`,
  };
}

const EVENT_LABELS: Record<string, string> = {
  created: "Auction scheduled",
  approved: "Auction approved",
  started: "Auction went live",
  bid: "Bid placed",
  extension: "Time extended (anti-sniping)",
  closed: "Auction closed",
  cancelled: "Auction cancelled",
};

/**
 * Single-auction detail: server-rendered state straight from the public
 * views, with the closer run first so status/countdowns are current.
 * Reserve price, bidder identities and operator data are never selected.
 */
export default async function AuctionDetailPage({ params }: Params) {
  const { id } = await params;

  try {
    const db = await createClient();
    if (db) await db.rpc("process_auctions");
  } catch {
    // Migration 0007 not applied yet: the fetch below falls back honestly.
  }

  const auction = await getAuctionByIdAsync(id);
  if (!auction) notFound();

  const db = await createClient();
  const {
    data: { user },
  } = (await db?.auth.getUser()) ?? { data: { user: null } };

  const [vehicle, bidsRes, eventsRes, winnerRes] = await Promise.all([
    getVehicleBySlugAsync(auction.vehicleSlug),
    db
      ?.from("public_bids")
      .select("id,amount,created_at,own_bidder_id")
      .eq("auction_id", auction.id)
      .order("created_at", { ascending: false })
      .limit(50),
    db
      ?.from("public_auction_events")
      .select("id,kind,payload,created_at")
      .eq("auction_id", auction.id)
      .order("created_at", { ascending: true })
      .limit(50),
    db
      ?.from("public_auction_winners")
      .select("winning_bid,decided_at")
      .eq("auction_id", auction.id)
      .maybeSingle(),
  ]);

  const bids = bidsRes?.data ?? [];
  const events = eventsRes?.data ?? [];
  const winner = winnerRes?.data ?? null;
  const serverNow = new Date().toISOString();
  const signedIn = Boolean(user);
  const openForBids = auction.status === "live" || auction.status === "ending_soon";
  const minNext =
    (auction.currentBid ?? auction.startingPrice - auction.minIncrement) +
    auction.minIncrement;
  const photo = vehicle?.photos[0]?.src ?? null;

  const statusLine = {
    scheduled: "Scheduled",
    live: "Live",
    ending_soon: "Ending soon",
    sold: "Sold",
    ended: "Ended",
  }[auction.status];

  return (
    <main className="min-h-screen bg-canvas text-primary">
      <AuctionRealtime label={`auction ${auction.id}`} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link
          href="/auctions"
          className="text-sm text-secondary underline hover:text-primary"
        >
          ← All auctions
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          {/* Vehicle + media */}
          <section>
            <div className="relative aspect-[3/2] overflow-hidden rounded-lg border border-subtle bg-elevated">
              {photo ? (
                // Plain <img>: storage URLs are outside next/image config.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo}
                  alt={auction.vehicleTitle}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-muted">
                  <span className="text-3xl" aria-hidden="true">
                    🚗
                  </span>
                  <span className="text-sm">Photos coming soon</span>
                </div>
              )}
            </div>
            <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">
              {auction.vehicleTitle}
            </h1>
            {auction.showroomName ? (
              auction.showroomSlug ? (
                <Link
                  href={`/showrooms/${auction.showroomSlug}`}
                  className="mt-1 inline-block text-sm text-secondary underline hover:text-primary"
                >
                  Via {auction.showroomName}
                </Link>
              ) : (
                <p className="mt-1 text-sm text-secondary">
                  Via {auction.showroomName}
                </p>
              )
            ) : null}
            {vehicle ? (
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted">Colour</dt>
                  <dd className="font-medium">{vehicle.colour || "Not stated"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Mileage</dt>
                  <dd className="font-medium">
                    {vehicle.mileageKm != null
                      ? `${vehicle.mileageKm.toLocaleString("en-BD")} km`
                      : "Not stated"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">Condition</dt>
                  <dd className="font-medium">{vehicle.condition}</dd>
                </div>
                <div>
                  <dt className="text-muted">Papers</dt>
                  <dd className="font-medium">{vehicle.papers}</dd>
                </div>
                <div>
                  <dt className="text-muted">Location</dt>
                  <dd className="font-medium">{vehicle.location || "Not stated"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Engine</dt>
                  <dd className="font-medium">
                    {vehicle.engineCc ? `${vehicle.engineCc} CC` : "Not stated"}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-sm text-secondary">
                Full listing details are unavailable right now — the auction
                itself remains valid.
              </p>
            )}
            {vehicle ? (
              <Link
                href={`/cars/${vehicle.slug}`}
                className="mt-4 inline-block text-sm font-bold text-crimson underline"
              >
                View full listing →
              </Link>
            ) : null}
          </section>

          {/* Auction state + bidding */}
          <section className="rounded-lg border border-subtle bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${
                  auction.status === "live"
                    ? "border-crimson/50 bg-crimson/10 text-crimson"
                    : auction.status === "ending_soon"
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                      : auction.status === "sold"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-subtle bg-elevated text-secondary"
                }`}
              >
                {statusLine}
              </span>
              {auction.status === "scheduled" ? (
                <AuctionCountdown
                  target={auction.startsAt}
                  serverNow={serverNow}
                  label="Starts in"
                  pastText="Starting…"
                  className="text-secondary"
                />
              ) : auction.status === "live" || auction.status === "ending_soon" ? (
                <AuctionCountdown
                  target={auction.endsAt}
                  serverNow={serverNow}
                  label="Ends in"
                  className={
                    auction.status === "ending_soon"
                      ? "text-amber-300"
                      : "text-secondary"
                  }
                />
              ) : null}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="rounded-md border border-subtle bg-canvas p-4">
                <p className="text-xs uppercase tracking-wide text-muted">
                  {auction.currentBid != null ? "Current bid" : "Starting price"}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                  {formatBDT(auction.currentBid ?? auction.startingPrice)}
                </p>
              </div>
              <div className="rounded-md border border-subtle bg-canvas p-4">
                <p className="text-xs uppercase tracking-wide text-muted">Bids</p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                  {auction.bidCount}
                </p>
              </div>
            </div>

            {auction.status === "sold" ? (
              <div className="mt-5 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
                <p className="font-bold text-emerald-300">
                  {winner
                    ? `Sold for ${formatBDT(winner.winning_bid)}`
                    : "Sold"}
                </p>
                <p className="mt-1 text-secondary">
                  The winner is settling directly with KZ MOTORS on WhatsApp.
                  Bidder identities are never published.
                </p>
              </div>
            ) : auction.status === "ended" ? (
              <div className="mt-5 rounded-md border border-subtle bg-elevated p-4 text-sm text-secondary">
                This auction ended without a sale. The listing stays
                available through the normal marketplace.
              </div>
            ) : openForBids ? (
              <div className="mt-5">
                <AuctionBidForm
                  auctionId={auction.id}
                  minNext={minNext}
                  signedIn={signedIn}
                />
              </div>
            ) : (
              <div className="mt-5 rounded-md border border-subtle bg-elevated p-4 text-sm text-secondary">
                Bidding opens when this auction goes live.
              </div>
            )}

            <a
              href={waLink(
                `Hello KZ MOTORS, I have a question about the auction for the ${auction.vehicleTitle} (ref ${auction.id.slice(0, 8)}).`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex rounded-md bg-live px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
            >
              Ask on WhatsApp
            </a>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              No online payment. Settlement, papers and handover are
              coordinated with KZ MOTORS on WhatsApp after the auction closes.
            </p>
          </section>
        </div>

        {/* Bid history — amounts and times only, identities hidden. */}
        <section className="mt-10" aria-labelledby="bid-history">
          <h2 id="bid-history" className="text-xl font-extrabold">
            Bid history
          </h2>
          {bidsRes?.error ? (
            <p role="alert" className="mt-3 text-sm text-secondary">
              Bid history is unavailable right now.
            </p>
          ) : bids.length === 0 ? (
            <p className="mt-3 text-sm text-secondary">No bids yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-lg border border-subtle">
              <table className="w-full min-w-[380px] text-sm">
                <thead>
                  <tr className="border-b border-subtle bg-elevated text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-4 py-3">Bid</th>
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3">Bidder</th>
                  </tr>
                </thead>
                <tbody>
                  {bids.map((b, i) => (
                    <tr
                      key={b.id}
                      className={i % 2 ? "bg-canvas" : "bg-surface"}
                    >
                      <td className="px-4 py-3 font-mono font-bold tabular-nums">
                        {formatBDT(b.amount)}
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        {formatTimestampDhaka(b.created_at)}
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        {b.own_bidder_id && b.own_bidder_id === user?.id
                          ? "You"
                          : "Bidder"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Event timeline — sanitized payloads only. */}
        <section className="mt-10" aria-labelledby="auction-timeline">
          <h2 id="auction-timeline" className="text-xl font-extrabold">
            Auction timeline
          </h2>
          {eventsRes?.error ? (
            <p role="alert" className="mt-3 text-sm text-secondary">
              Timeline unavailable right now.
            </p>
          ) : events.length === 0 ? (
            <p className="mt-3 text-sm text-secondary">No events yet.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {events.map((e) => {
                const payload =
                  e.payload && typeof e.payload === "object"
                    ? (e.payload as Record<string, unknown>)
                    : {};
                return (
                  <li
                    key={e.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-subtle bg-surface px-4 py-3 text-sm"
                  >
                    <span className="font-medium">
                      {EVENT_LABELS[e.kind] ?? e.kind}
                      {e.kind === "bid" && typeof payload.amount === "number"
                        ? ` — ${formatBDT(payload.amount)}`
                        : ""}
                      {e.kind === "closed" && typeof payload.outcome === "string"
                        ? ` (${payload.outcome === "sold" ? "sold" : "no sale"})`
                        : ""}
                    </span>
                    <span className="text-xs text-muted">
                      {formatTimestampDhaka(e.created_at)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}
