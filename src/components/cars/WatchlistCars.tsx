"use client";

import Link from "next/link";
import type { Vehicle } from "@/lib/types";
import { useWatchlistIds } from "@/lib/watchlist";
import { VehicleCard } from "@/components/cars/VehicleCard";
import { useLanguage } from "@/context/AppContext";

/**
 * Watchlist view for /cars?saved=1 (S3). The watchlist lives in
 * localStorage, so this filter can only run client-side: the server
 * page hands over the (already filter/sort-matched) vehicles and this
 * component keeps only the saved ones. Empty states are honest — a
 * fresh visitor has simply saved nothing yet.
 */
export function WatchlistCars({ vehicles }: { vehicles: Vehicle[] }) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const ids = useWatchlistIds();
  const saved = vehicles.filter((v) => ids.includes(v.slug));

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E61E2A]/40 bg-[#E61E2A]/5 px-4 py-3 dark:bg-[#E61E2A]/10">
        <p className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
          {bn ? "★ আপনার সংরক্ষিত গাড়ি" : "★ Your saved cars"} — {saved.length} {bn ? "টি" : "saved"}
        </p>
        <Link
          href="/cars"
          className="text-sm font-bold text-[#E61E2A] hover:underline"
        >
          {bn ? "সব গাড়ি দেখুন →" : "Show all cars →"}
        </Link>
      </div>

      {saved.length === 0 ? (
        <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-white px-6 py-12 text-center dark:border-[#262B35] dark:bg-[#13161B]">
          <h2 className="text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
            {bn ? "এখনো কোনো গাড়ি সংরক্ষিত নেই" : "No saved cars yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {bn
              ? "যেকোনো গাড়ির ☆ চিহ্নে ট্যাপ করে এখানে সংরক্ষণ করুন। আপনি না সরানো পর্যন্ত গাড়গুলো এই ডিভাইসে থাকবে।"
              : "Tap the ☆ on any car to save it here. Saved cars stay on this device until you remove them."}
          </p>
          <Link
            href="/cars"
            className="mt-5 inline-block rounded-lg bg-[#E61E2A] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#FF2E3B]"
          >
            {bn ? "গাড়ি দেখুন" : "Browse cars"}
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((vehicle) => (
            <VehicleCard key={vehicle.slug} vehicle={vehicle} />
          ))}
        </div>
      )}
    </div>
  );
}
