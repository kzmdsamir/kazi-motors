"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Inline horizontal filter strip (skill §3D) — no left sidebar.
 * Reads/writes URL search params so filters are shareable and the
 * server page does the filtering. Rendered inside <Suspense> by the
 * page (useSearchParams).
 *
 * Only filters with real options are offered: both cars are Toyota,
 * Wagon, CNG, Used, house stock in Uttara Sector 15. No Transmission
 * filter (no transmission data) and no Showroom filter (house stock).
 *
 * Sorts offered: Trending (newest listed — no click data exists), Newly listed, Price Low–High,
 * Price High–Low. No "Ending soon" / "No reserve" / "Lowest mileage"
 * — no auctions, no mileage data.
 */

type SortValue = "trending" | "new" | "price-asc" | "price-desc";

const SORTS: { value: SortValue; label: string }[] = [
  { value: "trending", label: "Trending" },
  { value: "new", label: "Newly listed" },
  { value: "price-asc", label: "Price: Low–High" },
  { value: "price-desc", label: "Price: High–Low" },
];

const SELECT_CLASS =
  "shrink-0 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-2 text-[13px] font-semibold text-[#111827] dark:border-[#262B35] dark:bg-[#1C2028] dark:text-[#F8FAFC]";

export function FilterStrip() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname, searchParams],
  );

  const setParam = useCallback(
    (key: string, value: string) => {
      updateParams((params) => {
        if (value) params.set(key, value);
        else params.delete(key);
      });
    },
    [updateParams],
  );

  const clearAll = useCallback(() => {
    router.replace(pathname, { scroll: false });
    setQuery("");
    setPriceMin("");
    setPriceMax("");
  }, [router, pathname]);

  // Text search + price inputs are local state, debounced into the URL
  // so typing doesn't rewrite the URL (and re-render the grid) per keystroke.
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [priceMin, setPriceMin] = useState(
    searchParams.get("priceMin") ?? "",
  );
  const [priceMax, setPriceMax] = useState(
    searchParams.get("priceMax") ?? "",
  );
  const debounceRef = useRef<number | null>(null);

  const debounceParam = useCallback(
    (key: string, value: string) => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
      debounceRef.current = window.setTimeout(() => {
        setParam(key, value);
      }, 300);
    },
    [setParam],
  );

  // Keep local inputs in sync when the URL changes elsewhere (e.g. Clear all).
  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);
  useEffect(() => {
    setPriceMin(searchParams.get("priceMin") ?? "");
  }, [searchParams]);
  useEffect(() => {
    setPriceMax(searchParams.get("priceMax") ?? "");
  }, [searchParams]);

  const activeSort = (searchParams.get("sort") as SortValue) || "trending";
  const hasActiveFilters = searchParams.toString().length > 0;

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-3 dark:border-[#262B35] dark:bg-[#13161B]">
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            debounceParam("q", event.target.value.trim());
          }}
          placeholder="Search Toyota Succeed, Probox, Uttara…"
          aria-label="Search cars"
          className="min-w-56 flex-1 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#111827] placeholder:text-[#6B7280] dark:border-[#262B35] dark:bg-[#1C2028] dark:text-[#F8FAFC]"
        />
        <select
          aria-label="Make"
          value={searchParams.get("make") ?? ""}
          onChange={(event) => setParam("make", event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Make: All</option>
          <option value="Toyota">Toyota</option>
        </select>
        <select
          aria-label="Model"
          value={searchParams.get("model") ?? ""}
          onChange={(event) => setParam("model", event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Model: All</option>
          <option value="Succeed">Succeed</option>
          <option value="Probox">Probox</option>
        </select>
        <select
          aria-label="Body type"
          value={searchParams.get("body") ?? ""}
          onChange={(event) => setParam("body", event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Body: All</option>
          <option value="Wagon">Wagon</option>
        </select>
        <select
          aria-label="Fuel"
          value={searchParams.get("fuel") ?? ""}
          onChange={(event) => setParam("fuel", event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Fuel: All</option>
          <option value="CNG">CNG</option>
        </select>
        <select
          aria-label="Condition"
          value={searchParams.get("condition") ?? ""}
          onChange={(event) => setParam("condition", event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Condition: All</option>
          <option value="Used">Used</option>
        </select>
        <select
          aria-label="Area"
          value={searchParams.get("area") ?? ""}
          onChange={(event) => setParam("area", event.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Area: All</option>
          <option value="Uttara Sector 15">Uttara Sector 15</option>
        </select>
        <input
          type="number"
          min={0}
          inputMode="numeric"
          value={priceMin}
          onChange={(event) => {
            setPriceMin(event.target.value);
            debounceParam("priceMin", event.target.value);
          }}
          placeholder="Min price (৳)"
          aria-label="Minimum price in BDT"
          className="w-32 shrink-0 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#111827] tabular-nums placeholder:text-[#6B7280] dark:border-[#262B35] dark:bg-[#1C2028] dark:text-[#F8FAFC]"
        />
        <input
          type="number"
          min={0}
          inputMode="numeric"
          value={priceMax}
          onChange={(event) => {
            setPriceMax(event.target.value);
            debounceParam("priceMax", event.target.value);
          }}
          placeholder="Max price (৳)"
          aria-label="Maximum price in BDT"
          className="w-32 shrink-0 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#111827] tabular-nums placeholder:text-[#6B7280] dark:border-[#262B35] dark:bg-[#1C2028] dark:text-[#F8FAFC]"
        />
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="shrink-0 rounded-md border border-[#E61E2A]/40 px-3 py-2 text-[13px] font-bold text-[#E61E2A] transition hover:bg-[#E61E2A]/10"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Sort underline tabs */}
      <div
        role="tablist"
        aria-label="Sort cars"
        className="mt-3 flex gap-1 overflow-x-auto border-t border-[#E5E7EB] pt-2 no-scrollbar dark:border-[#262B35]"
      >
        {SORTS.map((sort) => (
          <button
            key={sort.value}
            type="button"
            role="tab"
            aria-selected={activeSort === sort.value}
            onClick={() => setParam("sort", sort.value)}
            className={`shrink-0 border-b-2 px-3 py-1.5 text-[13px] font-bold transition ${
              activeSort === sort.value
                ? "border-[#E61E2A] text-[#E61E2A]"
                : "border-transparent text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#F8FAFC]"
            }`}
          >
            {sort.label}
          </button>
        ))}
      </div>
    </div>
  );
}
