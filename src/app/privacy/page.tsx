import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy | KZ MOTORS",
  description:
    "How KZ MOTORS handles your information: no accounts, no tracking, no third-party scripts. Your watchlist, compare list and parts enquiry list stay on your own device.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-primary">
        Privacy
      </h1>
      <p className="mt-2 text-sm text-muted">
        Last updated: 2 December 2026 · KZ MOTORS, Dhaka, Bangladesh
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-secondary sm:text-base">
        <section>
          <h2 className="text-lg font-bold text-primary">No accounts, no tracking</h2>
          <p className="mt-2">
            KZ MOTORS has no user accounts, no sign-in, and no third-party
            analytics or advertising trackers. We do not run Facebook Pixel,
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
    </main>
  );
}
