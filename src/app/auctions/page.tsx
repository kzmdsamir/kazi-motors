import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getAuctionsAsync, getVehiclesAsync } from "@/lib/data";
import { AuctionCard } from "@/components/auctions/AuctionCard";
import { AuctionRealtime } from "@/components/auctions/AuctionRealtime";
import { T } from "@/components/T";
import { WaLink } from "@/components/WaLink";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Auctions | KZ MOTORS",
  description:
    "Live car auctions on KZ MOTORS, Uttara, Dhaka. Real countdowns, real bids, server-recorded — settlement coordinated on WhatsApp.",
  alternates: { canonical: "/auctions" },
};

/**
 * Public auction board. Advances the clock-driven lifecycle through
 * process_auctions() (migration 0007) before reading, so scheduled ->
 * live -> ending_soon -> closed transitions are always fresh without a
 * cron dependency. With zero auctions the page stays the honest empty
 * state — no mock timers, bids or listings.
 */
export default async function AuctionsPage() {
  try {
    const db = await createClient();
    if (db) await db.rpc("process_auctions");
  } catch {
    // Migration 0007 not applied yet (or DB unreachable): render the
    // honest empty state from the typed fallback below.
  }

  const [auctions, vehicles] = await Promise.all([
    getAuctionsAsync(),
    getVehiclesAsync(),
  ]);
  const serverNow = new Date().toISOString();
  const photoBySlug = new Map(
    vehicles.map((v) => [v.slug, v.photos[0]?.src ?? null]),
  );

  let winningBids = new Map<string, number>();
  const soldIds = auctions.filter((a) => a.status === "sold").map((a) => a.id);
  if (soldIds.length) {
    try {
      const db = await createClient();
      if (db) {
        const { data } = await db
          .from("public_auction_winners")
          .select("auction_id,winning_bid")
          .in("auction_id", soldIds);
        if (data)
          winningBids = new Map(
            data.map((w: { auction_id: string; winning_bid: number }) => [
              w.auction_id,
              w.winning_bid,
            ]),
          );
      }
    } catch {
      // Winner amounts are optional decoration; cards fall back to "Sold".
    }
  }

  const liveCount = auctions.filter(
    (a) => a.status === "live" || a.status === "ending_soon",
  ).length;
  const hasAuctions = auctions.length > 0;

  return (
    <main className="min-h-screen bg-canvas text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Live car auctions",
            numberOfItems: auctions.length,
            itemListElement: auctions.map((a, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${SITE}/auctions/${a.slug}`,
              name: a.vehicleTitle,
            })),
          }),
        }}
      />
      <AuctionRealtime label="auction list" />
      <section className="bg-tech-grid relative overflow-hidden border-b border-subtle">
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-widest text-crimson">
            <T en="KZ Motors · Live Auctions" bn="KZ Motors · লাইভ নিলাম" />
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            <T en="Live Auctions" bn="লাইভ নিলাম" />
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-secondary">
            <T
              en={
                <>
                  Real-time bidding on reconditioned cars from Uttara showrooms —
                  with server-synced countdowns and verified bids.{" "}
                  {hasAuctions
                    ? "Every auction below is a real scheduled listing."
                    : "Auctions open here as soon as the first one goes live."}
                </>
              }
              bn={
                <>
                  উত্তরার শোরুমের রিকনডিশনড গাড়ির রিয়েল-টাইম বিডিং — সার্ভার-সিঙ্ক
                  কাউন্টডাউন ও যাচাইকৃত বিডসহ।{" "}
                  {hasAuctions
                    ? "নিচের প্রতিটি নিলাম বাস্তব তালিকাভুক্ত নিলাম।"
                    : "প্রথম নিলাম লাইভ হলেই এখানে খোলবে।"}
                </>
              }
            />
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {!hasAuctions ? (
          <div className="rounded-lg border border-subtle bg-surface px-6 py-16 text-center">
            <span
              aria-hidden="true"
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-elevated text-2xl"
            >
              ⏱
            </span>
            <h2 className="mt-5 text-2xl font-extrabold">
              <T en="No live auctions yet" bn="এখনো কোনো লাইভ নিলাম নেই" />
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
              <T
                en={
                  <>
                    There are no auctions running right now. Live auctions
                    launch soon — when they open, they will show here with real
                    countdowns, real current bids and real bid counts. Nothing
                    on this page is a preview of a fake auction.
                  </>
                }
                bn={
                  <>
                    এখন কোনো নিলাম চলছে না। লাইভ নিলাম শীঘ্রই শুরু হবে — খোলার পর
                    এখানে বাস্তব কাউন্টডাউন, বাস্তব বর্তমান বিড ও বিড সংখ্যা দেখা
                    যাবে। এই পাতায় কোনো নকল নিলামের প্রিভিউ নেই।
                  </>
                }
              />
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/cars"
                className="inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                <T en="Browse cars" bn="গাড়ি দেখুন" />
              </Link>
              <Link
                href="/showrooms"
                className="inline-flex rounded-md border border-subtle bg-elevated px-5 py-2.5 text-sm font-bold text-primary transition hover:border-crimson/60"
              >
                <T en="Browse showrooms" bn="শোরুম দেখুন" />
              </Link>
              <WaLink
                en="Hello KZ MOTORS, I would like to enquire about upcoming live auctions. Please let me know when the first auction opens."
                bn="স্বাগতম KZ MOTORS, আসন্ন লাইভ নিলাম সম্পর্কে জানতে চাই। প্রথম নিলাম খোলার সময় জানিয়ে দিন।"
                className="inline-flex rounded-md bg-live px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
              >
                <T en="WhatsApp for auction inquiries" bn="নিলাম সম্পর্কে WhatsApp-এ জিজ্ঞাসা" />
              </WaLink>
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-secondary tabular-nums">
              <T
                en={`${auctions.length} auction${auctions.length === 1 ? "" : "s"} listed${liveCount ? ` · ${liveCount} live now` : " · none live right now"}.`}
                bn={`${auctions.length} টি নিলাম তালিকাভুক্ত${liveCount ? ` · ${liveCount} টি এখন লাইভ` : " · এখন কোনোটি লাইভ নেই"}।`}
              />
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {auctions.map((a) => (
                <AuctionCard
                  key={a.id}
                  auction={a}
                  photo={photoBySlug.get(a.vehicleSlug) ?? null}
                  serverNow={serverNow}
                  winningBid={winningBids.get(a.id)}
                />
              ))}
            </div>
          </>
        )}

        {/* Rules: labelled as planned only while nothing is running. */}
        <section
          aria-labelledby="how-auctions-work"
          className="mt-12 rounded-lg border border-subtle bg-surface p-6 sm:p-8"
        >
          {hasAuctions ? (
            <p className="inline-flex rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300">
              <T en="Live rules" bn="লাইভ নিয়ম" />
            </p>
          ) : (
            <p className="inline-flex rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
              <T en="Planned — not live yet" bn="পরিকল্পিত — এখনো লাইভ নয়" />
            </p>
          )}
          <h2
            id="how-auctions-work"
            className="mt-4 text-xl font-extrabold sm:text-2xl"
          >
            <T en="How live auctions work" bn="লাইভ নিলাম কীভাবে চলে" />
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            <T
              en={
                hasAuctions
                  ? "These are the rules the running auction engine enforces."
                  : "These are the rules the auction engine is being built to. They describe the plan — none of them is running yet, because no auction has opened."
              }
              bn={
                hasAuctions
                  ? "এগুলো চালু থাকা নিলাম ইঞ্জিন যে নিয়ম মানে সেগুলো।"
                  : "এগুলো সেই নিয়ম যে অনুযায়ী নিলাম ইঞ্জিন তৈরি হচ্ছে। এগুলো পরিকল্পনা বর্ণনা করে — এখনো কোনোটি চলছে না, কারণ কোনো নিলাম খোলেনি।"
              }
            />
          </p>
          <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <li className="rounded-lg border border-subtle bg-canvas p-5">
              <h3 className="font-bold"><T en="1. Server-authoritative bids" bn="১. সার্ভার-নির্ভর বিড" /></h3>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                <T
                  en={
                    <>
                      Every bid is validated and recorded on the server, in
                      Dhaka time (Asia/Dhaka). The highest valid bid shown is
                      the real highest bid — never a placeholder. Signed-in
                      accounts only; sellers and platform operators cannot bid
                      on their own lots.
                    </>
                  }
                  bn={
                    <>
                      প্রতিটি বিড সার্ভারে যাচাই ও রেকর্ড হয়, ঢাকা সময়ে
                      (Asia/Dhaka)। সর্বোচ্চ বৈধ বিডই দেখানো হয় — কোনো জায়গায়
                      ভান নয়। শুধু সাইন-ইন অ্যাকাউন্ট; বিক্রেতা বা প্ল্যাটফর্ম
                      অপারেটর নিজের লটে বিড দিতে পারবেন না।
                    </>
                  }
                />
              </p>
            </li>
            <li className="rounded-lg border border-subtle bg-canvas p-5">
              <h3 className="font-bold"><T en="2. Anti-sniping protection" bn="২. অ্যান্টি-স্নাইপিং সুরক্ষা" /></h3>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                <T
                  en="A bid placed in the final 30 seconds extends the auction by 60 seconds, so no one wins by sniping in the last moment."
                  bn="শেষ ৩০ সেকেন্ডে দেওয়া বিড নিলাম ৬০ সেকেন্ড বাড়ায়, যাতে শেষ মুহূর্তে স্নাইপ করে কেউ জিততে না পারে।"
                />
              </p>
            </li>
            <li className="rounded-lg border border-subtle bg-canvas p-5">
              <h3 className="font-bold"><T en="3. Transparent countdowns" bn="৩. স্বচ্ছ কাউন্টডাউন" /></h3>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                <T
                  en={
                    <>
                      Countdowns are synced to the server clock, with live bid
                      counts and the current highest bid in BDT (South Asian
                      grouping, e.g. ৳ 42,50,000). Bidder identities are never
                      published — only amounts and times.
                    </>
                  }
                  bn={
                    <>
                      কাউন্টডাউন সার্ভার ঘড়ির সাথে সিঙ্ক, লাইভ বিড সংখ্যা ও
                      বর্তমান সর্বোচ্চ বিড BDT-তে (দক্ষিণ এশীয় গ্রুপিং, যেমন ৳
                      ৪২,৫০,০০০)। বিডারদের পরিচয় কখনো প্রকাশ হয় না — শুধু
                      পরিমাণ ও সময়।
                    </>
                  }
                />
              </p>
            </li>
            <li className="rounded-lg border border-subtle bg-canvas p-5">
              <h3 className="font-bold"><T en="4. WhatsApp settlement" bn="৪. WhatsApp সেটেলমেন্ট" /></h3>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                <T
                  en={
                    <>
                      When an auction closes, the winner is contacted on
                      WhatsApp to confirm the deal, papers and payment — no
                      payment is ever taken on the site itself.
                    </>
                  }
                  bn={
                    <>
                      নিলাম বন্ধ হলে বিজয়ীকে WhatsApp-এ যোগাযোগ করা হয় চুক্তি,
                      কাগজপত্র ও পেমেন্ট নিশ্চিত করতে — সাইটে কোনো অর্থ গ্রহণ
                      করা হয় না।
                    </>
                  }
                />
              </p>
            </li>
          </ol>
        </section>
      </section>
    </main>
  );
}
