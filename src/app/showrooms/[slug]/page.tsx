import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getShowroomBySlugAsync, getShowroomsAsync } from "@/lib/data";
import { showroomInquiryLink } from "@/lib/whatsapp";
import { formatRating } from "@/lib/format";
import { telHref } from "@/lib/phone";
import { showroomInitials } from "@/components/showrooms/ShowroomCard";
import { ShowroomTabs, type ShowroomTabId } from "./ShowroomTabs";

export async function generateStaticParams() {
  return (await getShowroomsAsync()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const showroom = await getShowroomBySlugAsync(slug);
  if (!showroom) return { title: "Showroom not found | KZ MOTORS" };
  return {
    title: `${showroom.name} | KZ MOTORS Showrooms`,
    description: `${showroom.name} — ${showroom.type} in ${showroom.sector}, Uttara, Dhaka. ${showroom.address}.`,
    alternates: { canonical: `/showrooms/${showroom.slug}` },
  };
}

const TAB_LABELS: Record<ShowroomTabId, string> = {
  cars: "Available Cars",
  auctions: "Live Auctions",
  sold: "Recently Sold",
};

export default async function ShowroomPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const showroom = await getShowroomBySlugAsync(slug);
  if (!showroom) notFound();

  const tabParam = (await searchParams)?.tab;
  const tab: ShowroomTabId =
    tabParam === "auctions" || tabParam === "sold" ? tabParam : "cars";

  const initials = showroomInitials(showroom.name);
  const rating = formatRating(showroom.ratingValue, showroom.ratingCount);
  // First valid number only; null -> plain text, no tel: link (S2).
  const phoneHref = telHref(showroom.phone);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    showroom.address,
  )}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: showroom.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: showroom.address,
      addressLocality: "Uttara, Dhaka",
      addressCountry: "BD",
    },
    ...(showroom.phone ? { telephone: showroom.phone } : {}),
  };

  return (
    <main className="min-h-screen bg-canvas text-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Split 12-col hero: monogram banner (8) + info card (4) */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left — monogram banner tile. No fleet photo exists for any showroom. */}
          <div className="bg-tech-grid relative flex min-h-[280px] items-end overflow-hidden rounded-lg border border-subtle bg-surface p-6 sm:min-h-[320px] lg:col-span-8">
            <span
              aria-hidden="true"
              className="absolute right-6 top-6 text-[120px] font-extrabold leading-none tracking-tight text-primary/5 sm:text-[180px]"
            >
              {initials}
            </span>
            <div className="relative">
              <span className="rounded border border-subtle bg-elevated px-2 py-1 text-xs font-semibold text-secondary">
                {showroom.type}
              </span>
              <h1 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {showroom.name}
              </h1>
              <p className="mt-2 text-sm text-secondary">
                {showroom.sector} · Uttara, Dhaka
              </p>
            </div>
          </div>

          {/* Right — dark info card */}
          <aside className="rounded-lg border border-subtle bg-surface p-6 lg:col-span-4">
            <div className="flex flex-col items-center text-center">
              <span
                aria-hidden="true"
                className="flex h-20 w-20 items-center justify-center rounded-full bg-elevated text-2xl font-extrabold text-white ring-2 ring-crimson"
              >
                {initials}
              </span>
              <h2 className="mt-4 text-lg font-bold leading-snug">
                {showroom.name}
              </h2>
              <p className="mt-1 text-[13px] text-secondary">
                {showroom.type} · {showroom.sector}
              </p>
              <p className="mt-2 text-sm font-medium text-amber-400 tabular-nums">
                {rating === "Not rated" ? "Not rated" : `★ ${rating}`}
              </p>
            </div>

            <dl className="mt-6 space-y-3 border-t border-subtle pt-5 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Address
                </dt>
                <dd className="mt-1 leading-relaxed text-primary">
                  {showroom.address}
                </dd>
              </div>
              {showroom.hours ? (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Business hours
                  </dt>
                  <dd className="mt-1 text-primary">{showroom.hours}</dd>
                </div>
              ) : null}
              {showroom.phone ? (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Phone
                  </dt>
                  <dd className="mt-1">
                    {phoneHref ? (
                      <a
                        href={phoneHref}
                        className="font-semibold text-primary hover:text-crimson-hover hover:underline tabular-nums"
                      >
                        {showroom.phone}
                      </a>
                    ) : (
                      <span className="font-semibold text-primary tabular-nums">
                        {showroom.phone}
                      </span>
                    )}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Source
                </dt>
                <dd className="mt-1 text-secondary">{showroom.source}</dd>
              </div>
            </dl>

            <a
              href={showroomInquiryLink(showroom)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 flex items-center justify-center gap-2 rounded-md bg-live px-4 py-3 text-sm font-bold text-white transition hover:bg-[#059669]"
            >
              WhatsApp Inquiry
            </a>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 flex items-center justify-center rounded-md border border-subtle bg-elevated px-4 py-2.5 text-sm font-bold text-primary transition hover:border-crimson/60"
            >
              Open in Maps
            </a>
          </aside>
        </div>
      </section>

      {/* Tabbed inventory — all three tabs are honest zero states. */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Suspense>
          <ShowroomTabs
            slug={showroom.slug}
            counts={{ cars: 0, auctions: 0, sold: 0 }}
          />
        </Suspense>

        <div className="py-10">
          {tab === "cars" && (
            <div className="rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
              <p className="text-lg font-bold">No cars listed yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                {showroom.name} has no vehicles listed on KZ MOTORS yet.
                Listings appear here as soon as the showroom lists a car with
                us.
              </p>
              <Link
                href="/cars"
                className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                Browse all cars
              </Link>
            </div>
          )}
          {tab === "auctions" && (
            <div className="rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
              <p className="text-lg font-bold">
                No live auctions at this showroom
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                {showroom.name} has no live auctions running right now. Live
                auctions will appear here once the auction system opens.
              </p>
              <Link
                href="/auctions"
                className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                View live auctions
              </Link>
            </div>
          )}
          {tab === "sold" && (
            <div className="rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
              <p className="text-lg font-bold">No recently sold cars listed</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                {showroom.name} has no completed sales recorded on KZ MOTORS
                yet. Sold cars will be listed here once sales are completed
                through the platform.
              </p>
              <Link
                href="/cars"
                className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                Browse available cars
              </Link>
            </div>
          )}
          <p className="sr-only">
            Showing tab: {TAB_LABELS[tab]} for {showroom.name}.
          </p>
        </div>

        <p>
          <Link
            href="/showrooms"
            className="text-sm font-semibold text-secondary hover:text-primary hover:underline"
          >
            ← Back to all showrooms
          </Link>
        </p>
      </section>
    </main>
  );
}
