import type { Metadata } from "next";
import Link from "next/link";
import { getLiveAuctions } from "@/lib/data";
import { waLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Live Auctions | KZ MOTORS",
  description:
    "Live car auctions on KZ MOTORS, Uttara, Dhaka. No auctions are running yet — live auctions launch soon with real countdowns and real bids.",
};

/**
 * Honest empty state: no auction data exists (the Cars & Bids live
 * capture is blocked and no auction feed is wired up). No mock timers,
 * no fake bids, no fake listings — only the planned rules, labelled
 * as planned, not live.
 */
export default async function AuctionsPage() {
  const liveAuctions = getLiveAuctions();

  return (
    <main className="min-h-screen bg-[#0B0D10] text-[#F8FAFC]">
      <section className="bg-tech-grid relative overflow-hidden border-b border-[#262B35]">
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-widest text-[#E61E2A]">
            KZ Motors · Live Auctions
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Live Auctions
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#9CA3AF]">
            Real-time bidding on reconditioned cars from Uttara showrooms —
            with server-synced countdowns and verified bids. Auctions open
            here as soon as the first one goes live.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {liveAuctions.length === 0 ? (
          <div className="rounded-lg border border-[#262B35] bg-[#13161B] px-6 py-16 text-center">
            <span
              aria-hidden="true"
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#1C2028] text-2xl"
            >
              ⏱
            </span>
            <h2 className="mt-5 text-2xl font-extrabold">
              No live auctions yet
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
              There are no auctions running right now. Live auctions launch
              soon — when they open, they will show here with real countdowns,
              real current bids and real bid counts. Nothing on this page is
              a preview of a fake auction.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/cars"
                className="inline-flex rounded-md bg-[#E61E2A] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#FF2E3B]"
              >
                Browse cars
              </Link>
              <Link
                href="/showrooms"
                className="inline-flex rounded-md border border-[#262B35] bg-[#1C2028] px-5 py-2.5 text-sm font-bold text-[#F8FAFC] transition hover:border-[#E61E2A]/60"
              >
                Browse showrooms
              </Link>
              <a
                href={waLink(
                  "Hello KZ MOTORS, I would like to enquire about upcoming live auctions. Please let me know when the first auction opens.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-md bg-[#10B981] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
              >
                WhatsApp for auction inquiries
              </a>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#9CA3AF] tabular-nums">
            {liveAuctions.length} live auction
            {liveAuctions.length === 1 ? "" : "s"} running.
          </p>
        )}

        {/* Planned rules — described as the plan, not as live features. */}
        <section
          aria-labelledby="how-auctions-work"
          className="mt-12 rounded-lg border border-[#262B35] bg-[#13161B] p-6 sm:p-8"
        >
          <p className="inline-flex rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
            Planned — not live yet
          </p>
          <h2
            id="how-auctions-work"
            className="mt-4 text-xl font-extrabold sm:text-2xl"
          >
            How live auctions will work
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9CA3AF]">
            These are the rules the auction engine is being built to. They
            describe the plan — none of them is running yet, because no
            auction has opened.
          </p>
          <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <li className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-5">
              <h3 className="font-bold">1. Server-authoritative bids</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3AF]">
                Every bid is validated and recorded on the server, in Dhaka
                time (Asia/Dhaka). The highest valid bid shown is the real
                highest bid — never a placeholder.
              </p>
            </li>
            <li className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-5">
              <h3 className="font-bold">2. Anti-sniping protection</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3AF]">
                A bid placed in the final 30 seconds extends the auction by
                60 seconds, so no one wins by sniping in the last moment.
              </p>
            </li>
            <li className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-5">
              <h3 className="font-bold">3. Transparent countdowns</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3AF]">
                Countdowns are synced to the server clock, with live bid
                counts and the current highest bid in BDT (South Asian
                grouping, e.g. ৳ 42,50,000).
              </p>
            </li>
            <li className="rounded-lg border border-[#262B35] bg-[#0B0D10] p-5">
              <h3 className="font-bold">4. WhatsApp settlement</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3AF]">
                When an auction closes, the winner is contacted on WhatsApp
                to confirm the deal, papers and payment — no payment is ever
                taken on the site itself.
              </p>
            </li>
          </ol>
        </section>
      </section>
    </main>
  );
}
