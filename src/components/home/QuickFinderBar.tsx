"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatBDT } from "@/lib/format";
import { useLanguage } from "@/context/AppContext";

type PriceRange = "any" | "under-650k" | "650k-plus";

function usePriceRanges(t: { mpFinderAnyPrice: string; mpFinderUnder: string; mpFinderAbove: string }) {
  return [
    { value: "any" as PriceRange, label: t.mpFinderAnyPrice },
    { value: "under-650k" as PriceRange, label: `${t.mpFinderUnder} ${formatBDT(650000)}` },
    { value: "650k-plus" as PriceRange, label: `${formatBDT(650000)} ${t.mpFinderAbove}` },
  ];
}

const SELECT_CLASS =
  "w-full rounded-md border border-subtle bg-elevated px-3 py-2.5 text-sm font-semibold text-primary focus:border-crimson focus:outline-none";

/**
 * Quick Vehicle Finder Bar (skill §3C). Every option comes from real
 * data passed in as props — never hardcoded makes, models or body types.
 * Search navigates to /cars with the /cars page's own query params
 * (make, model, body, priceMin, priceMax).
 */
export function QuickFinderBar({
  brands,
  models,
  bodyTypes,
}: {
  brands: string[];
  models: string[];
  bodyTypes: string[];
}) {
  const router = useRouter();
  const { t , lang } = useLanguage();
  const PRICE_RANGES = usePriceRanges(t);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [priceRange, setPriceRange] = useState<PriceRange>("any");
  const [bodyType, setBodyType] = useState("");

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (brand) params.set("make", brand);
    if (model) params.set("model", model);
    if (bodyType) params.set("body", bodyType);
    if (priceRange === "under-650k") params.set("priceMax", "650000");
    if (priceRange === "650k-plus") params.set("priceMin", "650000");
    const query = params.toString();
    router.push(query ? `/cars?${query}` : "/cars");
  };

  return (
    <form
      onSubmit={handleSearch}
      className="mt-8 grid grid-cols-1 gap-3 rounded-lg border border-subtle bg-surface p-4 shadow-xl sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]"
      role="search"
      aria-label={lang === "bn" ? "গাড়ি খুঁজুন" : "Find a car"}
    >
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted">
          {t.mpFinderBrand}
        </span>
        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          aria-label={lang === "bn" ? "ব্র্যান্ড" : "Brand"}
          className={SELECT_CLASS}
        >
          <option value="">{t.mpFinderAllBrands}</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted">
          {t.mpFinderModel}
        </span>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          aria-label={lang === "bn" ? "মডেল" : "Model"}
          className={SELECT_CLASS}
        >
          <option value="">{t.mpFinderAllModels}</option>
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted">
          {t.mpFinderPrice}
        </span>
        <select
          value={priceRange}
          onChange={(e) => setPriceRange(e.target.value as PriceRange)}
          aria-label={lang === "bn" ? "দামের পরিসর (BDT)" : "Price range in BDT"}
          className={SELECT_CLASS}
        >
          {PRICE_RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted">
          {t.mpFinderBody}
        </span>
        <select
          value={bodyType}
          onChange={(e) => setBodyType(e.target.value)}
          aria-label={lang === "bn" ? "বডি টাইপ" : "Body type"}
          className={SELECT_CLASS}
        >
          <option value="">{t.mpFinderAllBodies}</option>
          {bodyTypes.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        className="self-end rounded-md bg-crimson px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
      >
        {t.mpFinderSearch}
      </button>
    </form>
  );
}
