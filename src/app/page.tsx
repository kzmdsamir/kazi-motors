import type { Metadata } from "next";
import Link from "next/link";
import {
  getBrands,
  getCategories,
  getCounts,
  getFeaturedShowrooms,
  getLiveAuctions,
  getRecentlyListed,
  getTrendingVehicles,
} from "@/lib/data";
import { WHATSAPP_LINK } from "@/lib/config/contact";
import { generalInquiryLink } from "@/lib/whatsapp";
import { VehicleCard } from "@/components/cars/VehicleCard";
import { ShowroomCard } from "@/components/showrooms/ShowroomCard";
import { QuickFinderBar } from "@/components/home/QuickFinderBar";
import { PARTS } from "@/data/products";

export const metadata: Metadata = {
  title: "KZ MOTORS — Buy, Sell & Upgrade Cars in Bangladesh | Dhaka",
  description:
    "KZ MOTORS is Dhaka's car marketplace: buy genuine reconditioned cars, browse 140 Uttara showrooms, follow live auctions, and order genuine Japanese reconditioned car parts — all with honest papers and WhatsApp support.",
};

/** Decorative tachometer gauge motif for the hero — pure SVG, no image. */
function TachometerMotif() {
  return (
    <svg
      viewBox="0 0 320 180"
      className="h-36 w-auto text-crimson sm:h-44"
      aria-hidden="true"
    >
      <path
        d="M20 170 A 140 140 0 0 1 300 170"
        fill="none"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M48 170 A 112 112 0 0 1 272 170"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.35"
      />
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M160 30v14" />
        <path d="M160 30v14" transform="rotate(45 160 170)" />
        <path d="M160 30v14" transform="rotate(90 160 170)" />
        <path d="M160 30v14" transform="rotate(135 160 170)" />
        <path d="M160 30v14" transform="rotate(-45 160 170)" />
        <path d="M160 30v14" transform="rotate(-90 160 170)" />
        <path d="M160 30v14" transform="rotate(-135 160 170)" />
      </g>
      <path
        d="M160 170 L 252 78"
        stroke="#F8FAFC"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="160" cy="170" r="10" fill="#F8FAFC" />
    </svg>
  );
}

function SectionHeader({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-crimson">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
          {title}
        </h2>
        {copy && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary sm:text-base">
            {copy}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

const FAQS: { q: string; a: string }[] = [
  {
    q: "How do I buy a car from KZ MOTORS?",
    a: "Browse the cars on this page, open a listing, and tap WhatsApp Inquiry. We confirm the car's papers, arrange a viewing in Uttara Sector 15, Dhaka, and handle the deal directly — no online checkout, no hidden steps.",
  },
  {
    q: "Do you check the car's papers before a sale?",
    a: "Yes. Every listing states its papers status — fitness and tax token dates. Anything expired is flagged on the listing itself before any deal, never hidden. For example, the Toyota Succeed's tax token expired 1 Jun 2026 and is listed as needing renewal before sale.",
  },
  {
    q: "How do I enquire about a car or a part?",
    a: "Every listing has a WhatsApp Inquiry button, or message us directly on WhatsApp at +880 1625-222458. Tell us the car or part you need and we confirm price and fitment with you.",
  },
  {
    q: "Can I order car parts from KZ MOTORS?",
    a: `Yes. The Parts catalogue lists ${PARTS.length} genuine Japanese reconditioned parts for Toyota models such as Axio, Premio, Allion, Corolla, Noah and Hiace. Add parts to your enquiry list and confirm price and fitment on WhatsApp — prices are confirmed on enquiry, there is no online checkout.`,
  },
  {
    q: "Can I visit a showroom?",
    a: "The showroom directory lists 140 Uttara showrooms with their sector, address and phone number where available. Call the showroom ahead to confirm opening hours before visiting.",
  },
  {
    q: "Do you run live auctions yet?",
    a: "Not yet — the auction floor is being set up and no live auctions are running. Browse the cars for sale now, or message us on WhatsApp and we will let you know when auctions open.",
  },
];

const WHY_CHOOSE: { title: string; copy: string }[] = [
  {
    title: "Genuine parts",
    copy: `${PARTS.length} genuine Japanese reconditioned parts, matched to your car by model or chassis number — engines, gearboxes, brakes, suspension and more.`,
  },
  {
    title: "Honest papers",
    copy: "Every listing states its fitness and tax token status. Expired papers are flagged on the listing before any deal — never hidden, never glossed over.",
  },
  {
    title: "Uttara showrooms",
    copy: "A directory of 140 real Uttara showrooms with sector, address and phone number, so you can find a dealer near you and call ahead.",
  },
  {
    title: "WhatsApp support",
    copy: "Every car, part and showroom enquiry goes straight to WhatsApp. Prices are confirmed on enquiry by a real person — no checkout pressure, no bots.",
  },
];

export default function Home() {
  const counts = getCounts();
  const trending = getTrendingVehicles();
  const recent = getRecentlyListed();
  const featuredShowrooms = getFeaturedShowrooms(6);
  const brands = getBrands();
  const categories = getCategories();
  const liveAuctions = getLiveAuctions();
  const models = [...new Set(trending.map((v) => v.model))];

  return (
    <div id="top">
      {/* ------------------------------------------------ Hero */}
      <section className="bg-tech-grid border-b border-subtle bg-canvas">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-crimson">
                Buy • Sell • Upgrade
              </p>
              <h1 className="mt-3 text-4xl font-extrabold leading-none tracking-tight text-primary sm:text-5xl lg:text-6xl">
                DRIVE BETTER
                <span className="text-crimson"> • </span>
                GO FURTHER
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-secondary sm:text-lg">
                Dhaka&apos;s car marketplace — genuine reconditioned cars in
                Uttara, {counts.showrooms} showrooms to browse, and genuine
                Japanese parts. Every listing states its papers; every enquiry
                gets a human reply on WhatsApp.
              </p>
            </div>
            <div className="hidden shrink-0 lg:block" aria-hidden="true">
              <TachometerMotif />
            </div>
          </div>

          <QuickFinderBar brands={brands} models={models} bodyTypes={categories} />

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={generalInquiryLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-live px-4 py-2.5 text-sm font-extrabold text-white transition hover:brightness-110"
            >
              WhatsApp support
            </a>
            <Link
              href="/cars"
              className="inline-flex items-center rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm font-bold text-primary transition hover:border-crimson"
            >
              Browse all cars
            </Link>
            <dl className="ml-auto flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">Cars listed</dt>
                <dd className="font-mono font-bold tabular-nums text-primary">
                  {counts.vehicles}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">Showrooms</dt>
                <dd className="font-mono font-bold tabular-nums text-primary">
                  {counts.showrooms}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">Live auctions</dt>
                <dd className="font-mono font-bold tabular-nums text-primary">
                  {counts.liveAuctions}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Live Auctions */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label="Live auctions">
        <SectionHeader
          eyebrow="Live Auctions"
          title="Live Auctions"
          copy="Real-time bidding on verified cars. Auctions open soon — nothing is running yet, and we will not show a fake timer or a made-up bid."
        />
        {liveAuctions.length === 0 ? (
          <div className="rounded-lg border border-subtle bg-surface p-8 text-center">
            <p className="text-lg font-bold text-primary">No live auctions yet</p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
              The auction floor is being set up. Until the first auction opens,
              browse the cars for sale now — or message us on WhatsApp and
              we&apos;ll let you know when bidding starts.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/cars"
                className="rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
              >
                Browse cars
              </Link>
              <a
                href={generalInquiryLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-subtle bg-elevated px-4 py-2.5 text-sm font-bold text-primary transition hover:border-crimson"
              >
                Ask about auctions on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-subtle bg-surface p-8 text-center">
            <p className="text-lg font-bold text-primary">
              <span className="font-mono tabular-nums">{liveAuctions.length}</span>{" "}
              live auction{liveAuctions.length === 1 ? "" : "s"} running
            </p>
            <Link
              href="/auctions"
              className="mt-4 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
            >
              View live auctions
            </Link>
          </div>
        )}
      </section>

      {/* ------------------------------------------------ Trending Cars */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6" aria-label="Trending cars">
        <SectionHeader
          eyebrow="Trending"
          title="Trending Cars"
          copy="The most-viewed cars on KZ MOTORS right now, ranked by real clicks from the last 14 days."
          action={
            <Link
              href="/cars?sort=trending"
              className="text-sm font-bold text-crimson hover:underline"
            >
              View all cars →
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {trending.map((vehicle) => (
            <VehicleCard key={vehicle.slug} vehicle={vehicle} />
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ Featured Showrooms */}
      <section className="border-y border-subtle bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label="Featured showrooms">
          <SectionHeader
            eyebrow="Showrooms"
            title="Featured Showrooms"
            copy={`A first look at the Uttara showroom directory — ${counts.showrooms} showrooms listed, starting with these six.`}
            action={
              <Link
                href="/showrooms"
                className="text-sm font-bold text-crimson hover:underline"
              >
                View all {counts.showrooms} showrooms →
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredShowrooms.map((showroom) => (
              <ShowroomCard key={showroom.slug} showroom={showroom} />
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Browse by Brand / Category */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <SectionHeader eyebrow="Brands" title="Browse by Brand" />
            <div className="flex flex-wrap gap-3">
              {brands.map((brand) => (
                <Link
                  key={brand}
                  href={`/cars?make=${encodeURIComponent(brand)}`}
                  className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson hover:text-crimson"
                >
                  {brand}
                </Link>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">
              {brands.length} brand{brands.length === 1 ? "" : "s"} listed so
              far — more makes join as new cars arrive.
            </p>
          </div>
          <div>
            <SectionHeader eyebrow="Body Types" title="Browse by Category" />
            <div className="flex flex-wrap gap-3">
              {categories.map((category) => (
                <Link
                  key={category}
                  href={`/cars?body=${encodeURIComponent(category)}`}
                  className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson hover:text-crimson"
                >
                  {category}
                </Link>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">
              {categories.length} body type{categories.length === 1 ? "" : "s"}{" "}
              listed so far.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Recently Listed */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6" aria-label="Recently listed cars">
        <SectionHeader
          eyebrow="New In"
          title="Recently Listed"
          copy="The newest cars on the marketplace, most recently listed first."
          action={
            <Link
              href="/cars?sort=new"
              className="text-sm font-bold text-crimson hover:underline"
            >
              View all cars →
            </Link>
          }
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {recent.map((vehicle) => (
            <VehicleCard key={vehicle.slug} vehicle={vehicle} />
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ Why Choose */}
      <section className="border-y border-subtle bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label="Why choose KZ MOTORS">
          <SectionHeader
            eyebrow="Why KZ MOTORS"
            title="Why Choose KZ MOTORS"
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-subtle bg-elevated p-5"
              >
                <h3 className="text-base font-bold text-primary">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-secondary">
                  {item.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6" aria-label="Frequently asked questions">
        <SectionHeader eyebrow="FAQ" title="Frequently Asked Questions" />
        <div className="space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-lg border border-subtle bg-surface px-5 py-4"
            >
              <summary className="cursor-pointer list-none text-sm font-bold text-primary marker:hidden sm:text-base [&::-webkit-details-marker]:hidden">
                {faq.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-secondary">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ Contact */}
      <section id="contact" className="border-t border-subtle bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-crimson">
            Contact
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
            Talk to us on WhatsApp
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
            Questions about a car, a part, a showroom, or selling your own car?
            Message us — a real person replies, and prices are confirmed on
            enquiry.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-live px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
            >
              Chat on WhatsApp
            </a>
            <a
              href="tel:+8801625222458"
              className="rounded-lg border border-subtle bg-elevated px-5 py-3 text-sm font-bold tabular-nums text-primary transition hover:border-crimson"
            >
              +880 1625-222458
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">Dhaka, Bangladesh</p>
        </div>
      </section>
    </div>
  );
}
