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

export async function generateStaticParams() {
  return (await getVehiclesAsync()).map((vehicle) => ({ slug: vehicle.slug }));
}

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

  const specs: { label: string; value: string }[] = [
    { label: "Brand", value: vehicle.make },
    { label: "Model", value: vehicle.model },
    { label: "Year", value: String(vehicle.year) },
    { label: "Tax token valid to", value: vehicle.taxTokenValidTo ? formatDateDhaka(vehicle.taxTokenValidTo) : "Not stated" },
    { label: "CNG valid to", value: vehicle.cngValidTo ? formatDateDhaka(vehicle.cngValidTo) : "Not stated" },
    { label: "Reg Year", value: vehicle.regYear === null ? "Not stated" : String(vehicle.regYear) },
    { label: "Colour", value: vehicle.colour },
    { label: "Asking Price", value: formatBDT(vehicle.askingPrice) },
    {
      label: "Mileage",
      value: vehicle.mileageKm === null ? "Not stated" : `${vehicle.mileageKm} km`,
    },
    { label: "Engine CC", value: `${formatCC(vehicle.engineCc)}` },
    { label: "Fuel + CNG detail", value: fuelDetail },
    {
      label: "Transmission",
      value: vehicle.transmission ?? "Not stated",
    },
    { label: "Body Type", value: vehicle.bodyType },
    { label: "Condition", value: vehicle.condition },
    { label: "Location", value: vehicle.location },
    { label: "Seller", value: vehicle.seller },
    { label: "Listed date", value: formatDateDhaka(vehicle.listedDate) },
  ];

  // Verification notes — only what the data actually says.
  const verificationNotes: string[] = [];
  if (taxExpired) {
    verificationNotes.push(
      `${vehicle.papers.split("—")[0].trim()} — it must be renewed before sale.`,
    );
  }
  verificationNotes.push(
    `CNG detail per latest record: ${vehicle.fuelDetail}.`,
  );
  verificationNotes.push("Mileage is not stated in the listing.");
  verificationNotes.push("Transmission is not stated in the listing.");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Car",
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
            Explore Cars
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
              Photos coming soon
            </span>
            <p className="mt-3 max-w-md px-4 text-center text-[13px] text-[#9CA3AF]">
              No photos have been uploaded for this car yet. The specs and
              papers status below are the full listing.
            </p>
            <span className="absolute left-3 top-3 rounded bg-[#10B981] px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
              Available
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
          {vehicle.colour} · Reg {vehicle.regYear ?? 'Not stated'} · {vehicle.location} ·
          Listed {formatDateDhaka(vehicle.listedDate)}
        </p>

        {/* 2-column spec grid */}
        <section aria-labelledby="specs-heading" className="mt-8">
          <h2
            id="specs-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            Specifications
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#E5E7EB] sm:grid-cols-2 dark:border-[#262B35] dark:bg-[#262B35]">
            {specs.map((spec) => (
              <div
                key={spec.label}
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
            Papers Transparency
          </h2>
          {taxExpired ? (
            <div className="mt-3 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/10 px-4 py-4 dark:bg-[#F59E0B]/10">
              <p className="text-sm font-bold text-[#92400E] dark:text-[#F59E0B]">
                {vehicle.papers.split("—")[0].trim()}
              </p>
              <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                The tax token must be renewed before sale.
                {vehicle.fitnessValidTo
                  ? ` Fitness is valid to ${vehicle.fitnessValidTo}.`
                  : ""}
              </p>
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-4">
              <p className="text-sm font-bold text-[#065F46] dark:text-[#10B981]">
                Papers {vehicle.papers.toLowerCase()}
              </p>
              {vehicle.fitnessValidTo && (
                <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                  Fitness valid to {vehicle.fitnessValidTo}.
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
            Highlights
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
            Known Flaws &amp; Verification Notes
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {verificationNotes.map((note) => (
              <li key={note}>{note}</li>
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
            Enquire on WhatsApp — {formatBDT(vehicle.askingPrice)}
          </a>
        </div>

        {/* Similar vehicles */}
        <section aria-labelledby="similar-heading" className="mt-12">
          <h2
            id="similar-heading"
            className="text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC]"
          >
            Similar Vehicles
          </h2>
          {similar.length === 0 ? (
            <p className="mt-3 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              No similar vehicles listed yet.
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
