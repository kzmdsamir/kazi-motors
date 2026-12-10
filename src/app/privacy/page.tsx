import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy | KZ MOTORS",
  description:
    "How KZ MOTORS handles your information: staff authentication, private enquiries, essential storage and no advertising trackers. Your watchlist, compare list and parts enquiry list stay on your own device.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-primary">
        Privacy
      </h1>
      <p className="mt-2 text-sm text-muted">
        Last updated: 10 December 2026 · KZ MOTORS, Dhaka, Bangladesh
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-secondary sm:text-base">
        <section>
          <h2 className="text-lg font-bold text-primary">Accounts and essential storage</h2>
          <p className="mt-2">
            KZ MOTORS provides staff and invited showroom sign-in through Supabase Auth using essential session cookies. Public browsing needs no account. We use no third-party analytics or advertising trackers. We do not run Facebook Pixel,
            Google Analytics, or any ad-tech script on this site.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">What stays on your device</h2>
          <p className="mt-2">
            Your watchlist, compare list, parts enquiry list, theme and
            language choices are stored in your own browser&apos;s
            localStorage. They never leave your device and we cannot see
            them.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">What you send us on WhatsApp</h2>
          <p className="mt-2">
            When you message us on WhatsApp — a car enquiry, a parts list,
            or a showroom listing request — you share whatever you choose to
            write in that message. We use it only to answer you and arrange
            the deal, viewing, or listing. We do not sell or share your
            messages with anyone else.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Showroom directory data</h2>
          <p className="mt-2">
            The showroom directory lists business names, sectors, types,
            Google ratings and opening hours compiled from public Google
            Maps listings (November 2026). We do not publish showroom phone
            numbers or street addresses — enquiries about any showroom go
            through KZ MOTORS on WhatsApp. If you run a showroom listed here
            and want a detail corrected or removed, message us on WhatsApp
            and we will fix it.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-primary">Contact</h2>
          <p className="mt-2">
            Questions about this policy? Message KZ MOTORS on WhatsApp at
            +880 1625-222458, or see the{" "}
            <Link href="/terms" className="font-semibold text-crimson hover:underline">
              Terms
            </Link>
            .
          </p>
        </section>
      </div>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary">Website enquiries / ওয়েবসাইটের অনুরোধ</h2><p className="mt-3">Form submissions store your name, Bangladesh phone, message and listing reference privately in Supabase so authorized KZ MOTORS staff and, for showroom-routed enquiries, the invited owner/staff of that showroom can respond. Showroom membership and invitation changes are audited. Private showroom phone/address remain accessible only to authorized operators and that showroom’s members, never public. Operational alerts may be delivered through the owner-approved n8n workflow and Telegram. Failed alerts remain in a private retry queue; delivery is not guaranteed. Short-window IP/phone rate limits use keyed hashes, not analytics. Requests and audit records remain until reviewed under the owner’s retention process; no automatic deletion period is promised. Ask KZ MOTORS on WhatsApp for access, correction or deletion. We do not collect online payments.</p><p className="mt-3"><strong>Auction bids:</strong> bidding requires a signed-in account. Your bid amounts and times are shown publicly without your identity; reserve prices and bidder identities are never published. Auction winners settle with KZ MOTORS on WhatsApp — no online payment is taken. Sellers and platform operators cannot bid on their own lots.</p><p className="mt-3">নিলামে অংশ নিতে সাইন-ইন অ্যাকাউন্ট লাগবে। আপনার বিডের পরিমাণ ও সময় প্রকাশিত হয়, কিন্তু পরিচয় নয়; রিজার্ভ মূল্য ও বিডারের পরিচয় কখনো প্রকাশিত হয় না। নিলামের সেটেলমেন্ট KZ MOTORS-এর WhatsApp-এ; অনলাইন পেমেন্ট নেই।</p><p className="mt-3">উত্তর দেওয়ার জন্য আপনার নাম, মোবাইল নম্বর ও বার্তা ব্যক্তিগতভাবে সংরক্ষণ করা হয়। অনুমোদিত KZ MOTORS কর্মী এবং সংশ্লিষ্ট শোরুমের আমন্ত্রিত মালিক/কর্মীরা দেখতে পারেন। ব্যক্তিগত সতর্কবার্তা পাঠানো হতে পারে। অনলাইন পেমেন্ট নেই। তথ্য সংশোধন বা মুছতে WhatsApp-এ যোগাযোগ করুন।</p></section>
    </main>
  );
}
