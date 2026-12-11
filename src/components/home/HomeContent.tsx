"use client";

import Link from "next/link";
import type { Showroom, Vehicle } from "@/lib/types";
import { WHATSAPP_LINK } from "@/lib/config/contact";
import { generalInquiryLink } from "@/lib/whatsapp";
import { VehicleCard } from "@/components/cars/VehicleCard";
import { ShowroomCard } from "@/components/showrooms/ShowroomCard";
import { QuickFinderBar } from "@/components/home/QuickFinderBar";
import { useLanguage } from "@/context/AppContext";

/**
 * Homepage content (client) — translated through the EN/BN string table
 * (useLanguage). The server page (src/app/page.tsx) keeps metadata and
 * passes the real data in as props. Phase 5 extends the same EN/BN
 * coverage to every public page plus admin/portal.
 */
export function HomeContent({
  counts,
  hero,
  trending,
  recent,
  featuredShowrooms,
  brands,
  categories,
  liveAuctions,
  models,
  partsCount,
}: {
  hero?: {title:string;body:string;title_bn:string;body_bn:string} | null;
  counts: { showrooms: number; vehicles: number; auctions: number; liveAuctions: number };
  trending: Vehicle[];
  recent: Vehicle[];
  featuredShowrooms: Showroom[];
  brands: string[];
  categories: string[];
  liveAuctions: unknown[];
  models: string[];
  partsCount: number;
}) {
  const { t, lang } = useLanguage();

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
    { q: t.mpFaq1q, a: t.mpFaq1a },
    { q: t.mpFaq2q, a: t.mpFaq2a },
    { q: t.mpFaq3q, a: t.mpFaq3a },
    { q: t.mpFaq4q, a: t.mpFaq4a(partsCount) },
    { q: t.mpFaq5q, a: t.mpFaq5a(counts.showrooms) },
    { q: t.mpFaq6q, a: t.mpFaq6a },
  ];

  const WHY_CHOOSE: { title: string; copy: string }[] = [
    { title: t.mpWhy1Title, copy: t.mpWhy1Copy(partsCount) },
    { title: t.mpWhy2Title, copy: t.mpWhy2Copy },
    { title: t.mpWhy3Title, copy: t.mpWhy3Copy(counts.showrooms) },
    { title: t.mpWhy4Title, copy: t.mpWhy4Copy },
  ];

  return (
    <div id="top">
      {/* ------------------------------------------------ Hero */}
      <section className="bg-tech-grid border-b border-subtle bg-canvas">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-crimson">
                {t.mpHeroEyebrow}
              </p>
              <h1 className="mt-3 text-4xl font-extrabold leading-none tracking-tight text-primary sm:text-5xl lg:text-6xl">
                {hero ? (lang==='bn'?hero.title_bn:hero.title) : <>{t.mpHeroTitleA}<span className="text-crimson"> • </span>{t.mpHeroTitleB}</>}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-secondary sm:text-lg">
                {hero?(lang==='bn'?hero.body_bn:hero.body):t.mpHeroSub(counts.showrooms)}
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
              {t.mpWhatsappSupport}
            </a>
            <Link
              href="/cars"
              className="inline-flex items-center rounded-lg border border-subtle bg-surface px-4 py-2.5 text-sm font-bold text-primary transition hover:border-crimson"
            >
              {t.mpBrowseAllCars}
            </Link>
            <dl className="ml-auto flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">{t.mpCarsListed}</dt>
                <dd className="font-mono font-bold tabular-nums text-primary">
                  {counts.vehicles}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">{t.mpShowrooms}</dt>
                <dd className="font-mono font-bold tabular-nums text-primary">
                  {counts.showrooms}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-muted">{t.mpLiveAuctions}</dt>
                <dd className="font-mono font-bold tabular-nums text-primary">
                  {counts.liveAuctions}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Live Auctions */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label={lang === "bn" ? "লাইভ নিলাম" : "Live auctions"}>
        <SectionHeader
          eyebrow={t.mpLiveTitle}
          title={t.mpLiveTitle}
          copy={t.mpLiveCopy}
        />
        {liveAuctions.length === 0 ? (
          <div className="rounded-lg border border-subtle bg-surface p-8 text-center">
            <p className="text-lg font-bold text-primary">{t.mpNoAuctions}</p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
              {t.mpNoAuctionsCopy}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/cars"
                className="rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
              >
                {t.mpBrowseCars}
              </Link>
              <a
                href={generalInquiryLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-subtle bg-elevated px-4 py-2.5 text-sm font-bold text-primary transition hover:border-crimson"
              >
                {t.mpAskAuctions}
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-subtle bg-surface p-8 text-center">
            <p className="text-lg font-bold text-primary">
              {t.mpLiveRunning(liveAuctions.length)}
            </p>
            <Link
              href="/auctions"
              className="mt-4 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
            >
              {t.mpViewLive}
            </Link>
          </div>
        )}
      </section>

      {/* ------------------------------------------------ Trending Cars */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6" aria-label={lang === "bn" ? "ট্রেন্ডিং গাড়ি" : "Trending cars"}>
        <SectionHeader
          eyebrow={t.mpTrendingTitle}
          title={t.mpTrendingTitle}
          copy={t.mpTrendingCopy}
          action={
            <Link
              href="/cars?sort=trending"
              className="text-sm font-bold text-crimson hover:underline"
            >
              {t.mpViewAllCars}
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
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label={lang === "bn" ? "নির্বাচিত শোরুম" : "Featured showrooms"}>
          <SectionHeader
            eyebrow={t.mpShowrooms}
            title={t.mpShowroomsTitle}
            copy={t.mpShowroomsCopy(counts.showrooms)}
            action={
              <Link
                href="/showrooms"
                className="text-sm font-bold text-crimson hover:underline"
              >
                {t.mpViewAllShowrooms(counts.showrooms)}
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
            <SectionHeader eyebrow={t.mpBrandsTitle} title={t.mpBrandsTitle} />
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
              {t.mpBrandsNote(brands.length)}
            </p>
          </div>
          <div>
            <SectionHeader eyebrow={t.mpCategoriesTitle} title={t.mpCategoriesTitle} />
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
              {t.mpCategoriesNote(categories.length)}
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Recently Listed */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6" aria-label={lang === "bn" ? "সম্প্রতি যোগ হওয়া গাড়ি" : "Recently listed cars"}>
        <SectionHeader
          eyebrow={t.mpRecentTitle}
          title={t.mpRecentTitle}
          copy={t.mpRecentCopy}
          action={
            <Link
              href="/cars?sort=new"
              className="text-sm font-bold text-crimson hover:underline"
            >
              {lang === "bn" ? "সব গাড়ি দেখুন →" : "View all cars →"}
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
      <section id="about" className="border-y border-subtle bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6" aria-label={lang === "bn" ? "কেন KZ MOTORS" : "Why choose KZ MOTORS"}>
          <SectionHeader
            eyebrow={t.mpWhyTitle}
            title={t.mpWhyTitle}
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
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6" aria-label={lang === "bn" ? "সচরাচর জিজ্ঞাসা" : "Frequently asked questions"}>
        <SectionHeader eyebrow={t.mpFaqTitle} title={t.mpFaqTitle} />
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
            {t.mpNavContact}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
            {t.mpContactTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-secondary sm:text-base">
            {t.mpContactCopy}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-live px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
            >
              {t.mpChatWhatsapp}
            </a>
            <a
              href="tel:+8801625222458"
              className="rounded-lg border border-subtle bg-elevated px-5 py-3 text-sm font-bold tabular-nums text-primary transition hover:border-crimson"
            >
              +880 1625-222458
            </a>
          </div>
          <p className="mt-4 text-sm text-muted">
            {lang === "bn" ? "ঢাকা, বাংলাদেশ" : "Dhaka, Bangladesh"}
          </p>
        </div>
      </section>
    </div>
  );
}
