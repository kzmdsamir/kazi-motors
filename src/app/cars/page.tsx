import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getVehiclesAsync } from "@/lib/data";
import type { Vehicle } from "@/lib/types";
import { T } from "@/components/T";
import { FilterStrip } from "@/components/cars/FilterStrip";
import { VehicleCard } from "@/components/cars/VehicleCard";
import { WatchlistCars } from "@/components/cars/WatchlistCars";

export const metadata: Metadata = {
  title: "Explore Cars | KZ MOTORS",
  description:
    "Browse cars for sale in Dhaka from KZ Motors — Toyota Succeed and Toyota Probox, both in Uttara Sector 15. Honest specs, real prices, WhatsApp inquiry.",
  alternates: { canonical: "/cars" },
};

type CarsSearchParams = {
  q?: string;
  make?: string;
  model?: string;
  body?: string;
  fuel?: string;
  condition?: string;
  priceMin?: string;
  priceMax?: string;
  area?: string;
  sort?: string;
  saved?: string;
};

function matches(vehicle: Vehicle, sp: CarsSearchParams): boolean {
  const q = sp.q?.trim().toLowerCase();
  if (q) {
    const haystack = [
      vehicle.make,
      vehicle.model,
      String(vehicle.year),
      String(vehicle.regYear),
      vehicle.location,
      vehicle.seller,
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (sp.make && vehicle.make.toLowerCase() !== sp.make.toLowerCase())
    return false;
  if (sp.model && vehicle.model.toLowerCase() !== sp.model.toLowerCase())
    return false;
  if (sp.body && vehicle.bodyType.toLowerCase() !== sp.body.toLowerCase())
    return false;
  if (sp.fuel && vehicle.fuel.toLowerCase() !== sp.fuel.toLowerCase())
    return false;
  if (
    sp.condition &&
    vehicle.condition.toLowerCase() !== sp.condition.toLowerCase()
  )
    return false;
  if (
    sp.area &&
    !vehicle.location.toLowerCase().includes(sp.area.toLowerCase())
  )
    return false;
  const priceMin = sp.priceMin ? Number(sp.priceMin) : NaN;
  if (!Number.isNaN(priceMin) && (vehicle.askingPrice === null || vehicle.askingPrice < priceMin)) return false;
  const priceMax = sp.priceMax ? Number(sp.priceMax) : NaN;
  if (!Number.isNaN(priceMax) && (vehicle.askingPrice === null || vehicle.askingPrice > priceMax)) return false;
  return true;
}

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

function sortVehicles(vehicles: Vehicle[], sort: string | undefined): Vehicle[] {
  const sorted = [...vehicles];
  switch (sort) {
    case "new":
      return sorted.sort((a, b) => b.listedDate.localeCompare(a.listedDate));
    case "price-asc":
      return sorted.sort((a, b) => (a.askingPrice ?? Infinity) - (b.askingPrice ?? Infinity));
    case "price-desc":
      return sorted.sort((a, b) => (b.askingPrice ?? -Infinity) - (a.askingPrice ?? -Infinity));
    case "trending":
    default:
      // "Trending" = most recently listed (no click data exists on the site).
      return sorted.sort((a, b) => b.listedDate.localeCompare(a.listedDate));
  }
}

export default async function CarsPage({
  searchParams,
}: {
  searchParams: Promise<CarsSearchParams>;
}) {
  const sp = await searchParams;
  const savedOnly = sp.saved === "1";
  const vehicles = sortVehicles(
    (await getVehiclesAsync()).filter((vehicle) => matches(vehicle, sp)),
    sp.sort,
  );
  const count = vehicles.length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Cars for sale in Dhaka",
            numberOfItems: vehicles.length,
            itemListElement: vehicles.map((v, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${SITE}/cars/${v.slug}`,
              name: `${v.year} ${v.make} ${v.model}`,
            })),
          }),
        }}
      />
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] dark:text-[#F8FAFC] sm:text-3xl">
          <T en="Explore Cars" bn="গাড়ি ঘুরে দেখুন" />
        </h1>
        <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
          <T
            en={
              <>
                Cars for sale in Dhaka from KZ Motors — honest specs, real
                prices, WhatsApp inquiry.
              </>
            }
            bn={
              <>
                KZ Motors-এর ঢাকায় বিক্রয়ের গাড়ি — সৎ স্পেক, বাস্তব দাম,
                WhatsApp-এ জিজ্ঞাসা।
              </>
            }
          />
        </p>
      </header>

      <Suspense
        fallback={
          <div className="rounded-lg border border-[#E5E7EB] bg-white p-3 text-sm text-[#6B7280] dark:border-[#262B35] dark:bg-[#13161B]">
            <T en="Loading filters…" bn="ফিল্টার লোড হচ্ছে…" />
          </div>
        }
      >
        <FilterStrip />
      </Suspense>

      {savedOnly ? (
        <WatchlistCars vehicles={vehicles} />
      ) : (
        <>
          <p
            aria-live="polite"
            className="mt-4 text-sm font-semibold text-[#4B5563] tabular-nums dark:text-[#9CA3AF]"
          >
            {count} <T en={count === 1 ? "car" : "cars"} bn={count === 1 ? "টি গাড়ি" : "টি গাড়ি"} />
          </p>

          {count === 0 ? (
            <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-white px-6 py-12 text-center dark:border-[#262B35] dark:bg-[#13161B]">
              <h2 className="text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                <T en="No cars match these filters" bn="এই ফিল্টারে কোনো গাড়ি মেলেনি" />
              </h2>
              <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                <T
                  en={
                    <>
                      Try widening the price range or clearing a filter — only
                      two cars are listed right now.
                    </>
                  }
                  bn={
                    <>
                      দামের পরিসর বড় করুন বা ফিল্টার মুছে দেখুন — এখন মাত্র দুটি
                      গাড়ি তালিকাভুক্ত আছে।
                    </>
                  }
                />
              </p>
              <Link
                href="/cars"
                className="mt-5 inline-block rounded-lg bg-[#E61E2A] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#FF2E3B]"
              >
                <T en="Clear filters" bn="ফিল্টার মুছুন" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => (
                <VehicleCard key={vehicle.slug} vehicle={vehicle} />
              ))}
            </div>
          )}
        </>
      )}

    </main>
  );
}
