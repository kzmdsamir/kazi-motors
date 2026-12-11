"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/AppContext";

/**
 * Directory search + area filter chips, URL-synced (?q= & ?sector=).
 * Typing updates ?q= (debounced); chips update ?sector= immediately.
 * The server page does the actual filtering from the query params.
 */
export function SearchFilters({
  sectors,
  totalCount,
}: {
  sectors: string[];
  totalCount: number;
}) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") ?? "";
  const sectorParam = searchParams.get("sector") ?? "All";
  const [query, setQuery] = useState(qParam);

  // Keep the input in sync when the URL changes (e.g. back/forward).
  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  // Debounced ?q= sync while typing.
  useEffect(() => {
    const t = setTimeout(() => {
      if (query === qParam) return;
      const params = new URLSearchParams(searchParams.toString());
      if (query.trim()) params.set("q", query.trim());
      else params.delete("q");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const setSector = (sector: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (sector === "All") params.delete("sector");
    else params.set("sector", sector);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const clearAll = () => {
    setQuery("");
    router.replace(pathname, { scroll: false });
  };

  return (
    <div>
      <div className="relative max-w-xl">
        <label htmlFor="showroom-search" className="sr-only">
          {bn ? "নাম, এলাকা বা ধরন দিয়ে শোরুম খুঁজুন" : "Search showrooms by name, area or type"}
        </label>
        <span
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-5 w-5"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </span>
        <input
          id="showroom-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={bn ? "শোরুমের নাম বা সেক্টর খুঁজুন…" : "Search showroom name or sector…"}
          className="w-full rounded-lg border border-subtle bg-surface py-3 pl-11 pr-4 text-sm text-primary placeholder:text-muted transition focus:border-crimson focus:outline-none"
        />
      </div>

      <div
        className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label={bn ? "এলাকা দিয়ে ফিল্টার" : "Filter by area"}
      >
        {["All", ...sectors].map((sector) => {
          const active = sectorParam === sector;
          return (
            <button
              key={sector}
              type="button"
              onClick={() => setSector(sector)}
              aria-pressed={active}
              className={
                active
                  ? "shrink-0 rounded-full bg-crimson px-4 py-2 text-xs font-bold text-white transition hover:bg-crimson-hover"
                  : "shrink-0 rounded-full border border-subtle bg-surface px-4 py-2 text-xs font-semibold text-secondary transition hover:border-crimson/60 hover:text-primary"
              }
            >
              {sector === "All" ? (bn ? "সব" : "All") : sector}
            </button>
          );
        })}
        {(qParam || sectorParam !== "All") && (
          <button
            type="button"
            onClick={clearAll}
            className="shrink-0 rounded-full border border-subtle bg-transparent px-4 py-2 text-xs font-semibold text-muted transition hover:text-primary"
          >
            {bn ? "ফিল্টার মুছুন" : "Clear filters"}
          </button>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {bn ? `${totalCount} টি শোরুম বর্তমান ফিল্টারে মিলেছে।` : `${totalCount} showrooms match the current filters.`}
      </p>
    </div>
  );
}
