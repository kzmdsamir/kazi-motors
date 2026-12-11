import { InquiryForm } from "@/components/inquiries/InquiryForm";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVehicleBySlugAsync, getVehiclesAsync } from "@/lib/data";
import { formatCC, formatBDT, formatDateDhaka } from "@/lib/format";
import { vehicleInquiryLink } from "@/lib/whatsapp";
import {
  VehicleActionBar,
  VehicleCard,
} from "@/components/cars/VehicleCard";
import { VehicleGallery } from "@/components/cars/VehicleGallery";
import { T } from "@/components/T";

export async function generateStaticParams() {
  return (await getVehiclesAsync()).map((vehicle) => ({ slug: vehicle.slug }));
}

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getVehicleBySlugAsync(slug);
  if (!vehicle) {
    return { title: "Car not found | KZ MOTORS" };
  }
  return {
    title: `${vehicle.year} ${vehicle.make} ${vehicle.model} for sale in Dhaka | KZ MOTORS`,
    description: `${vehicle.year} ${vehicle.make} ${vehicle.model} for sale in Dhaka — ${formatBDT(vehicle.askingPrice)}, ${formatCC(vehicle.engineCc)}, ${vehicle.fuel}, ${vehicle.location}. Papers status: ${vehicle.papers}. Enquire on WhatsApp.`,
    alternates: { canonical: `/cars/${vehicle.slug}` },
  };
}

export default async function CarDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vehicle = await getVehicleBySlugAsync(slug);
  if (!vehicle) notFound();

  const taxExpired = vehicle.taxTokenExpired;
  const similar = (await getVehiclesAsync()).filter((v) => v.slug !== vehicle.slug);

  const fuelDetail = `${vehicle.fuel} · ${vehicle.fuelDetail}`;

  const specs: { label: React.ReactNode; value: React.ReactNode }[] = [
    { label: <T en="Brand" bn="ব্র্যান্ড" />, value: vehicle.make },
    { label: <T en="Model" bn="মডেল" />, value: vehicle.model },
    { label: <T en="Year" bn="বছর" />, value: String(vehicle.year) },
    {
      label: <T en="Tax token valid to" bn="ট্যাক্স টোকেন মেয়াদ" />,
      value: vehicle.taxTokenValidTo ? formatDateDhaka(vehicle.taxTokenValidTo) : <T en="Not stated" bn="উল্লেখ নেই" />,
    },
    {
      label: <T en="CNG valid to" bn="CNG মেয়াদ" />,
      value: vehicle.cngValidTo ? formatDateDhaka(vehicle.cngValidTo) : <T en="Not stated" bn="উল্লেখ নেই" />,
    },
    {
      label: <T en="Reg Year" bn="নিবন্ধন বছর" />,
      value: vehicle.regYear === null ? <T en="Not stated" bn="উল্লেখ নেই" /> : String(vehicle.regYear),
    },
    { label: <T en="Colour" bn="রং" />, value: vehicle.colour },
    { label: <T en="Asking Price" bn="চাওয়া দাম" />, value: formatBDT(vehicle.askingPrice) },
    {
      label: <T en="Mileage" bn="মাইলেজ" />,
      value: vehicle.mileageKm === null ? <T en="Not stated" bn="উল্লেখ নেই" /> : `${vehicle.mileageKm} km`,
    },
    { label: <T en="Engine CC" bn="ইঞ্জিন CC" />, value: `${formatCC(vehicle.engineCc)}` },
    { label: <T en="Fuel + CNG detail" bn="জ্বালানি + CNG বিবরণ" />, value: fuelDetail },
    {
      label: <T en="Transmission" bn="ট্রান্সমিশন" />,
      value: vehicle.transmission ?? <T en="Not stated" bn="উল্লেখ নেই" />,
    },
    { label: <T en="Body Type" bn="বডি টাইপ" />, value: vehicle.bodyType },
    { label: <T en="Condition" bn="অবস্থা" />, value: vehicle.condition },
    { label: <T en="Location" bn="অবস্থান" />, value: vehicle.location },
    { label: <T en="Seller" bn="বিক্রেতা" />, value: vehicle.seller },
    { label: <T en="Listed date" bn="তালিকাভুক্তের তারিখ" />, value: formatDateDhaka(vehicle.listedDate) },
  ];

  // Verification notes — only what the data actually says.
  const verificationNotes: React.ReactNode[] = [];
  if (taxExpired) {
    verificationNotes.push(
      <T
        key="tax"
        en={`${vehicle.papers.split("—")[0].trim()} — it must be renewed before sale.`}
        bn={`${vehicle.papers.split("—")[0].trim()} — বিক্রয়ের আগে নবায়ন করতে হবে।`}
      />,
    );
  }
  verificationNotes.push(
    <T
      key="cng"
      en={`CNG detail per latest record: ${vehicle.fuelDetail}.`}
      bn={`সর্বশেষ রেকর্ড অনুযায়ী CNG বিবরণ: ${vehicle.fuelDetail}।`}
    />,
  );
  verificationNotes.push(
    <T key="mileage" en="Mileage is not stated in the listing." bn="তালিকায় মাইলেজ উল্লেখ করা নেই।" />,
  );
  verificationNotes.push(
    <T key="transmission" en="Transmission is not stated in the listing." bn="তালিকায় ট্রান্সমিশন উল্লেখ করা নেই।" />,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Car",
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Cars", item: `${SITE}/cars` },
        {
          "@type": "ListItem",
          position: 3,
          name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
          item: `${SITE}/cars/${vehicle.slug}`,
        },
      ],
    },
    name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    brand: { "@type": "Brand", name: vehicle.make },
    model: vehicle.model,
    vehicleModelDate: String(vehicle.year),
    bodyType: vehicle.bodyType,
    color: vehicle.colour,
    fuelType: vehicle.fuel,
    vehicleEngine: {
      "@type": "EngineSpecification",
      engineDisplacement: vehicle.engineCc === null ? undefined : formatCC(vehicle.engineCc),
    },
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      price: vehicle.askingPrice ?? undefined,
      priceCurrency: "BDT",
      availability: "https://schema.org/InStock",
      seller: { "@type": "Organization", name: vehicle.seller },
    },
  };

  return (
    <main className="pb-16">
      <VehicleActionBar vehicle={vehicle} />

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <nav
          aria-label="Breadcrumb"
          className="text-[13px] font-semibold text-[#6B7280] dark:text-[#9CA3AF]"
        >
          <Link href="/cars" className="hover:text-[#E61E2A] hover:underline">
            <T en="Explore Cars" bn="গাড়ি ঘুরে দেখুন" />
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-[#111827] dark:text-[#F8FAFC]">
            {vehicle.year} {vehicle.make} {vehicle.model}
          </span>
        </nav>

        {/* Photo gallery when verified photos exist; otherwise the honest
            "Photos coming soon" tile — never a stock photo. */}
        {vehicle.photos.length > 0 ? (
          <div className="mt-4">
            <VehicleGallery
              photos={vehicle.photos}
              title={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            />
          </div>
        ) : (
          <div className="relative mt-4 flex aspect-[3/2] flex-col items-center justify-center overflow-hidden rounded-lg bg-[#0B0D10] sm:aspect-[16/8]">
            <span
              aria-hidden="true"
              className="text-8xl font-extrabold tracking-tight text-[#E61E2A] sm:text-9xl"
            >
              {vehicle.model.charAt(0)}
            </span>
            <span className="mt-3 text-xs font-bold uppercase tracking-[0.18em] text-[#9CA3AF]">
              {vehicle.make} {vehicle.model}
            </span>
            <span className="mt-2 rounded bg-white/10 px-3 py-1 text-[13px] font-semibold text-[#F8FAFC]">
              <T en="Photos coming soon" bn="ছবি শীঘ্রই আসবে" />
            </span>
            <p className="mt-3 max-w-md px-4 text-center text-[13px] text-[#9CA3AF]">
              <T
                en={
                  <>
                    No photos have been uploaded for this car yet. The specs
                    and papers status below are the full listing.
                  </>
                }
                bn={
                  <>
                    এই গাড়ির এখনো কোনো ছবি আপলোড হয়নি। নিচের স্পেক ও কাগজপত্রের
                    অবস্থাই পূর্ণ তালিকা।
                  </>
                }
              />
            </p>
            <span className="absolute left-3 top-3 rounded bg-[#10B981] px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              <T en="Available" bn="খালি আছে" />
            </span>
            <span className="absolute bottom-3 left-3 rounded bg-[rgba(11,13,16,0.85)] px-2.5 py-1.5 text-[13px] font-bold text-[#F8FAFC] tabular-nums backdrop-blur-md">
              {formatBDT(vehicle.askingPrice)}&nbsp;|&nbsp;{formatCC(vehicle.engineCc)}
              · {vehicle.fuel}
            </span>
          </div>
        )}

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#111827] dark:text-[#F8FAFC] sm:text-3xl">
          {vehicle.year} {vehicle.make} {vehicle.model}
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
          {vehicle.colour} · <T en="Reg" bn="নিবন্ধন" /> {vehicle.regYear ?? <T en="Not stated" bn="উল্লেখ নেই" />} · {vehicle.location} ·{" "}
          <T en="Listed" bn="তালিকাভুক্ত" /> {formatDateDhaka(vehicle.listedDate)}
        </p>

        {/* 2-column spec grid */}
        <section aria-labelledby="specs-heading" className="mt-8">
          <h2
            id="specs-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            <T en="Specifications" bn="স্পেকিফিকেশন" />
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#E5E7EB] sm:grid-cols-2 dark:border-[#262B35] dark:bg-[#262B35]">
            {specs.map((spec, i) => (
              <div
                key={i}
                className="flex items-baseline justify-between gap-4 bg-white px-4 py-3 dark:bg-[#13161B]"
              >
                <dt className="text-[13px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                  {spec.label}
                </dt>
                <dd className="text-right text-sm font-semibold text-[#111827] tabular-nums dark:text-[#F8FAFC]">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Papers Transparency */}
        <section aria-labelledby="papers-heading" className="mt-8">
          <h2
            id="papers-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            <T en="Papers Transparency" bn="কাগজপত্রের স্বচ্ছতা" />
          </h2>
          {taxExpired ? (
            <div className="mt-3 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-4 py-4 dark:bg-[#F59E0B]/10">
              <p className="text-sm font-bold text-[#92400E] dark:text-[#F59E0B]">
                {vehicle.papers.split("—")[0].trim()}
              </p>
              <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                <T
                  en="The tax token must be renewed before sale."
                  bn="বিক্রয়ের আগে ট্যাক্স টোকেন নবায়ন করতে হবে।"
                />
                {vehicle.fitnessValidTo
                  ? ` ${"Fitness is valid to"} ${vehicle.fitnessValidTo}.`
                  : ""}
              </p>
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-4">
              <p className="text-sm font-bold text-[#065F46] dark:text-[#10B981]">
                <T en="Papers" bn="কাগজপত্র" /> {vehicle.papers.toLowerCase()}
              </p>
              {vehicle.fitnessValidTo && (
                <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                  <T en="Fitness valid to" bn="ফিটনেস মেয়াদ" /> {vehicle.fitnessValidTo}.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Highlights */}
        <section aria-labelledby="highlights-heading" className="mt-8">
          <h2
            id="highlights-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            <T en="Highlights" bn="হাইলাইট" />
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#111827] dark:text-[#F8FAFC]">
            {vehicle.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
        </section>

        {/* Known flaws / verification notes */}
        <section aria-labelledby="flaws-heading" className="mt-8">
          <h2
            id="flaws-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            <T en="Known Flaws &amp; Verification Notes" bn="জানা ত্রুটি ও যাচাই নোট" />
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {verificationNotes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </section>

        {/* WhatsApp CTA (no Place Bid — marketplace listing, not auction) */}
        <div className="mt-8">
          <a
            href={vehicleInquiryLink(vehicle)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg bg-[#10B981] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#059669]"
          >
            <T en="Enquire on WhatsApp" bn="WhatsApp-এ জিজ্ঞাসা করুন" /> — {formatBDT(vehicle.askingPrice)}
          </a>
        </div>

        {/* Similar vehicles */}
        <section aria-labelledby="similar-heading" className="mt-12">
          <h2
            id="similar-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            <T en="Similar Vehicles" bn="অনুরূপ গাড়ি" />
          </h2>
          {similar.length === 0 ? (
            <p className="mt-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              <T en="No similar vehicles listed yet." bn="এখনো অনুরূপ গাড়ি তালিকাভুক্ত হয়নি।" />
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((other) => (
                <VehicleCard key={other.slug} vehicle={other} />
              ))}
            </div>
          )}
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    <div className="mx-auto max-w-3xl px-4"><InquiryForm kind="vehicle" reference={vehicle.slug}/></div>
</main>
  );
}
