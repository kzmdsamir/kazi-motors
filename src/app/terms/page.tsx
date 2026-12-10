import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms | KZ MOTORS",
  description:
    "Terms for using the KZ MOTORS marketplace: listings are as described, papers status is stated honestly, prices are confirmed on enquiry, and no payment is ever taken on this site.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-primary">
        Terms
      </h1>
      <p className="mt-2 text-sm text-muted">
        Last updated: 10 December 2026 · KZ MOTORS, Dhaka, Bangladesh
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-secondary sm:text-base">
        <section>
          <h2 className="text-lg font-bold text-primary">What this site is</h2>
          <p className="mt-2">
            KZ MOTORS is a car marketplace and parts enquiry service in
            Dhaka, Bangladesh. Listings describe real cars and real
            showrooms. There is no online checkout and no payment is ever
            taken on this site — deals, viewings and payments are arranged
            directly with us on WhatsApp.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Listings and papers</h2>
          <p className="mt-2">
            Every car listing states its papers status — fitness and tax
            token dates — as recorded. Anything expired is flagged on the
            listing. Specifications are given as recorded; where a detail is
            not known (for example mileage or transmission), the listing
            says &ldquo;Not stated&rdquo; rather than guessing. Always
            inspect a car and verify its papers in person before paying.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Prices</h2>
          <p className="mt-2">
            Asking prices are shown on car listings. Parts prices are
            confirmed on enquiry only — the catalogue never lists a price we
            cannot honour. Final prices are agreed with us on WhatsApp
            before any deal.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Showroom directory</h2>
          <p className="mt-2">
            The directory lists Uttara showrooms from public Google Maps
            data (November 2026). Details may have changed since then — call
            the showroom ahead to confirm hours and availability. KZ MOTORS
            does not own or operate the listed showrooms.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Auctions</h2>
          <p className="mt-2">
            No live auctions are running yet. When auctions open, their
            rules (starting bid, reserve, anti-sniping) will be shown on the
            auction page before bidding starts.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Acceptable use</h2>
          <p className="mt-2">
            Do not misuse the site — no scraping of the showroom directory
            for spam, no false enquiries, no attempt to interfere with the
            service. We may block abusive use.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Contact</h2>
          <p className="mt-2">
            Questions about these terms? Message KZ MOTORS on WhatsApp at
            +880 1625-222458, or see the{" "}
            <Link href="/privacy" className="font-semibold text-crimson hover:underline">
              Privacy
            </Link>{" "}
            page.
          </p>
        </section>
      </div>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary">Live auctions</h2><p className="mt-3">Bidding requires a signed-in account. Every bid is a real commitment to purchase at that amount if you win. Auctions run on server time; a bid in the final 30 seconds extends the auction by 60 seconds (anti-sniping). The highest valid bid at closing wins; if a reserve was set and not met, or there are no bids, the auction ends without a sale. Sellers, showroom members and KZ MOTORS operators cannot bid on their own lots. Settlement is arranged directly with KZ MOTORS on WhatsApp — no online payment is offered on this site. Scheduled or live auctions may be cancelled by KZ MOTORS before they close; every auction action is audited and nothing is hard-deleted.</p></section>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary">Invited showroom portal</h2><p className="mt-3">Portal access requires an administrator invitation to an existing account. Use only the showroom workspaces assigned to you. Owners may edit the private showroom profile; owners and staff may manage their assigned inventory and inquiry workflow. Publish only verified listing facts and use buyer contact details only to respond to their inquiry. Do not publish private contact details, exact street addresses, chassis/engine numbers or owner-identifying information in listing text or photos. Registration plates may appear in car photos under the owner’s policy. Access can be revoked and changes are audited. Photo upload/review remains with KZ MOTORS.</p></section>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary">Website enquiries / অনুরোধ</h2><p className="mt-3">Submitting a form creates a request, not an order, reservation, valuation or promise of availability. Provide only your own contact details. No checkout or payment is offered. Automated alerts can be delayed; use WhatsApp for urgent requests. Repeated or abusive requests may be rate limited.</p><p className="mt-3">ফর্ম জমা দেওয়া কোনো অর্ডার বা বুকিং নয়। নিজের যোগাযোগের তথ্য দিন। অনলাইন পেমেন্ট নেই। জরুরি প্রয়োজনে WhatsApp করুন। অতিরিক্ত অনুরোধ সাময়িকভাবে সীমিত হতে পারে।</p></section>
    </main>
  );
}
