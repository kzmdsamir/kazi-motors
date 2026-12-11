import { VehicleCard } from "@/components/cars/VehicleCard";
import { InquiryForm } from "@/components/inquiries/InquiryForm";
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getShowroomBySlugAsync, getShowroomsAsync, getVehiclesAsync } from "@/lib/data";
import { showroomInquiryLink } from "@/lib/whatsapp";
import { formatRating } from "@/lib/format";
import { showroomInitials } from "@/components/showrooms/ShowroomCard";
import { ShowroomTabs, type ShowroomTabId } from "./ShowroomTabs";
import { T } from "@/components/T";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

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
    description: `${showroom.name} — ${showroom.type} in ${showroom.sector}, Uttara, Dhaka. Enquiries through KZ MOTORS on WhatsApp.`,
    alternates: { canonical: `/showrooms/${showroom.slug}` },
  };
}

const TAB_LABELS: Record<ShowroomTabId, string> = {
  cars: "Available Cars",
  auctions: "Live Auctions",
  sold: "Recently Sold",
};

const TAB_LABELS_BN: Record<ShowroomTabId, string> = {
  cars: "খালি গাড়ি",
  auctions: "লাইভ নিলাম",
  sold: "সম্প্রতি বিক্রিত",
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

  const vehicles = (await getVehiclesAsync()).filter(v => v.showroomSlug === slug);
  const tabParam = (await searchParams)?.tab;
  const tab: ShowroomTabId =
    tabParam === "auctions" || tabParam === "sold" ? tabParam : "cars";

  const initials = showroomInitials(showroom.name);
  const rating = formatRating(showroom.ratingValue, showroom.ratingCount);

  // Hero photo resolved from the sheet's Image column (Showroom.image).
  // Plain <img> (not next/image) on purpose: the image URL source is not
  // known ahead of time, and next/image would need remotePatterns config
  // for a remote URL. Empty/whitespace-only = no image.
  const heroImage =
    showroom.image && showroom.image.trim() !== "" ? showroom.image : null;

  // Area map query is built from the SECTOR ONLY — never the showroom
  // name (one name carries a street address, which must stay unpublished).
  const sectorKnown =
    showroom.sector.trim() !== "" &&
    showroom.sector !== "Sector not stated";
  const mapArea = sectorKnown
    ? `${showroom.sector}, Uttara, Dhaka`
    : "Uttara, Dhaka";
  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
    mapArea,
  )}&output=embed`;

  // JSON-LD carries name, type and area only — never a street address
  // or a showroom phone number (privacy: those stay in the sheet only).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Showrooms", item: `${SITE}/showrooms` },
        { "@type": "ListItem", position: 3, name: showroom.name, item: `${SITE}/showrooms/${showroom.slug}` },
      ],
    },
    name: showroom.name,
    address: {
      "@type": "PostalAddress",
      addressLocality: `${showroom.sector}, Uttara, Dhaka`,
      addressCountry: "BD",
    },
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
          {/* Left — hero banner: showroom photo when one exists, else the
              monogram tile, unchanged. */}
          {heroImage ? (
            <div className="relative flex min-h-[280px] items-end overflow-hidden rounded-lg border border-subtle bg-surface sm:min-h-[320px] lg:col-span-8">
              <img
                src={heroImage}
                alt={showroom.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15"
              />
              <div className="relative p-6">
                <span className="rounded border border-white/30 bg-black/50 px-2 py-1 text-xs font-semibold text-white">
                  {showroom.type}
                </span>
                <h1 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                  {showroom.name}
                </h1>
                <p className="mt-2 text-sm text-white/85">
                  {showroom.sector} · <T en="Uttara, Dhaka" bn="উত্তরা, ঢাকা" />
                </p>
              </div>
            </div>
          ) : (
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
                  {showroom.sector} · <T en="Uttara, Dhaka" bn="উত্তরা, ঢাকা" />
                </p>
              </div>
            </div>
          )}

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
                {rating === "Not rated" ? <T en="Not rated" bn="রেটিং নেই" /> : `★ ${rating}`}
              </p>
            </div>

            <dl className="mt-6 space-y-4 border-t border-subtle pt-5 text-sm">
              <div className="text-center">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  <T en="Area" bn="এলাকা" />
                </dt>
                <dd className="mt-1 leading-relaxed text-primary">
                  {showroom.sector} · <T en="Uttara, Dhaka" bn="উত্তরা, ঢাকা" />
                </dd>
              </div>
              {showroom.hours ? (
                <div className="text-center">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    <T en="Business hours" bn="খোলার সময়" />
                  </dt>
                  <dd className="mt-1 text-primary">{showroom.hours}</dd>
                </div>
              ) : null}
              <div className="text-center">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                  <T en="Phone" bn="ফোন" />
                  </dt>
                <dd className="mt-1">
                  <a
                    href="tel:+8801625222458"
                    className="font-medium text-primary hover:underline"
                  >
                    +880 1625-222458
                  </a>
                </dd>
              </div>
            </dl>

            <a
              href={showroomInquiryLink(showroom)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 flex items-center justify-center gap-2 rounded-md bg-live px-4 py-3 text-sm font-bold text-white transition hover:bg-[#059669]"
            >
              <T en="WhatsApp Inquiry" bn="WhatsApp-এ জিজ্ঞাসা" />
            </a>
            <p className="mt-3 text-center text-xs leading-relaxed text-muted">
              <T
                en={
                  <>
                    The showroom&rsquo;s own phone number and street address are
                    not published — contact KZ MOTORS on WhatsApp and we will
                    help you reach this showroom.
                  </>
                }
                bn={
                  <>
                    শোরুমের নিজস্ব ফোন নম্বর ও ঠিকানা প্রকাশ করা হয় না — WhatsApp-এ
                    KZ MOTORS-এর সাথে যোগাযোগ করুন, আমরা এই শোরুমে পৌঁছাতে
                    সাহায্য করব।
                  </>
                }
              />
            </p>
            <iframe
              title={`Map of ${mapArea}`}
              src={mapSrc}
              loading="lazy"
              className="mt-5 h-[160px] w-full rounded-md border border-subtle"
            />
          </aside>
        </div>
      </section>

      {/* Public inventory — tenant draft/private records never enter this list. */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Suspense>
          <ShowroomTabs
            slug={showroom.slug}
            counts={{ cars: vehicles.length, auctions: 0, sold: 0 }}
          />
        </Suspense>

        <div className="py-10">
          {tab === "cars" && vehicles.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{vehicles.map(v=><VehicleCard key={v.slug} vehicle={v}/>)}</div>}
          {tab === "cars" && !vehicles.length && (
            <div className="rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
              <p className="text-lg font-bold"><T en="No cars listed yet" bn="এখনো কোনো গাড়ি তালিকাভুক্ত নেই" /></p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                <T
                  en={
                    <>
                      {showroom.name} has no vehicles listed on KZ MOTORS yet.
                      Listings appear here as soon as the showroom lists a car
                      with us.
                    </>
                  }
                  bn={
                    <>
                      {showroom.name}-এর KZ MOTORS-এ এখনো কোনো গাড়ি তালিকাভুক্ত
                      হয়নি। শোরুম যখন আমাদের সাথে গাড়ি তালিকাভুক্ত করবে, তখনই
                      এখানে দেখা যাবে।
                    </>
                  }
                />
              </p>
              <Link
                href="/cars"
                className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                <T en="Browse all cars" bn="সব গাড়ি দেখুন" />
              </Link>
            </div>
          )}
          {tab === "auctions" && (
            <div className="rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
              <p className="text-lg font-bold">
                <T en="No live auctions at this showroom" bn="এই শোরুমে কোনো লাইভ নিলাম নেই" />
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                <T
                  en={
                    <>
                      {showroom.name} has no live auctions running right now.
                      Live auctions will appear here once the auction system
                      opens.
                    </>
                  }
                  bn={
                    <>
                      {showroom.name}-এ এখনো কোনো লাইভ নিলাম চলছে না। নিলাম ব্যবস্থা
                      চালু হলে লাইভ নিলাম এখানে দেখা যাবে।
                    </>
                  }
                />
              </p>
              <Link
                href="/auctions"
                className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                <T en="View live auctions" bn="লাইভ নিলাম দেখুন" />
              </Link>
            </div>
          )}
          {tab === "sold" && (
            <div className="rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
              <p className="text-lg font-bold"><T en="No recently sold cars listed" bn="সম্প্রতি বিক্রি হওয়া গাড়ি তালিকাভুক্ত নেই" /></p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
                <T
                  en={
                    <>
                      {showroom.name} has no completed sales recorded on KZ
                      MOTORS yet. Sold cars will be listed here once sales are
                      completed through the platform.
                    </>
                  }
                  bn={
                    <>
                      {showroom.name}-এর KZ MOTORS-এ কোনো বিক্রয় সম্পন্ন হয়নি।
                      প্ল্যাটফর্মের মাধ্যমে বিক্রয় সম্পন্ন হলে বিক্রি হওয়া গাড়ি
                      এখানে তালিকাভুক্ত হবে।
                    </>
                  }
                />
              </p>
              <Link
                href="/cars"
                className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
              >
                <T en="Browse available cars" bn="খালি গাড়িগুলো দেখুন" />
              </Link>
            </div>
          )}
          <p className="sr-only">
            <T
              en={`Showing tab: ${TAB_LABELS[tab]} for ${showroom.name}.`}
              bn={`ট্যাব দেখানো হচ্ছে: ${TAB_LABELS_BN[tab]} — ${showroom.name}।`}
            />
          </p>
        </div>

        <p>
          <Link
            href="/showrooms"
            className="text-sm font-semibold text-secondary hover:text-primary hover:underline"
          >
            <T en="← Back to all showrooms" bn="← সব শোরুমে ফিরে যান" />
          </Link>
        </p>
      </section>
    <div className="mx-auto max-w-3xl px-4"><InquiryForm kind="showroom" reference={showroom.slug}/></div>
</main>
  );
}
