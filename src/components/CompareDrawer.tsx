"use client";

import { useState } from "react";
import Link from "next/link";
import { useVehicles } from "@/context/VehiclesContext";
import { formatCC, formatBDT } from "@/lib/format";
import {
  MAX_COMPARE,
  clearCompare,
  useCompareIds,
} from "@/lib/compare";
import { useLanguage } from "@/context/AppContext";

/**
 * Compare drawer (skill §3F). No props — reads pinned slugs from
 * `@/lib/compare` and the vehicles from `@/lib/data`.
 *
 * Renders nothing when empty. Otherwise a fixed bottom tray; expanding
 * it opens a side-by-side spec matrix. Positioned per the shared
 * contract (bottom-4, centred on desktop) so it never collides with
 * the WhatsApp float — the float hides itself while compare is open.
 */
export function CompareDrawer() {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const allVehicles = useVehicles();
  const ids = useCompareIds();
  const [expanded, setExpanded] = useState(false);

  if (ids.length === 0) return null;

  const vehicles = allVehicles.filter((vehicle) =>
    ids.includes(vehicle.slug),
  );
  if (vehicles.length === 0) return null;

  const rows: { label: string; value: (v: (typeof vehicles)[number]) => string }[] = [
    {
      label: bn ? "চাওয়া দাম" : "Asking Price",
      value: (v) => formatBDT(v.askingPrice),
    },
    {
      label: bn ? "মডেল / নিবন্ধন বছর" : "Model / Reg Year",
      value: (v) => `${v.year} ${v.make} ${v.model} · ${bn ? "নিবন্ধন" : "Reg"} ${v.regYear ?? (bn ? "উল্লেখ নেই" : "Not stated")}`,
    },
    {
      label: bn ? "মাইলেজ" : "Mileage",
      value: (v) =>
        v.mileageKm === null
          ? bn ? "উল্লেখ নেই" : "Not stated"
          : `${v.mileageKm.toLocaleString("en-IN")} km`,
    },
    {
      label: bn ? "ইঞ্জিন CC" : "Engine CC",
      value: (v) => `${formatCC(v.engineCc)}`,
    },
    {
      label: bn ? "জ্বালানি ও ট্রান্সমিশন" : "Fuel & Transmission",
      value: (v) =>
        `${v.fuel}${v.transmission ? ` · ${v.transmission}` : bn ? " · উল্লেখ নেই" : " · Not stated"}`,
    },
    {
      label: bn ? "অবস্থা" : "Condition",
      value: (v) => v.condition,
    },
    {
      label: bn ? "কাগজপত্রের অবস্থা" : "Papers status",
      value: (v) => v.papers,
    },
    {
      label: bn ? "অবস্থান" : "Location",
      value: (v) => v.location,
    },
    {
      label: bn ? "বিক্রেতা" : "Seller",
      value: (v) => v.seller,
    },
  ];

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-3xl sm:-translate-x-1/2">
      {expanded && (
        <div className="mb-3 max-h-[70vh] overflow-auto rounded-lg border border-subtle bg-elevated shadow-2xl">
          <div className="sticky top-0 flex items-center justify-between border-b border-subtle bg-elevated px-4 py-3">
            <h2 className="text-sm font-bold text-primary">
              {bn ? `তুলনা ${vehicles.length}/${MAX_COMPARE} টি গাড়ি` : `Compare ${vehicles.length}/${MAX_COMPARE} Vehicles`}
            </h2>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label={bn ? "তুলনা বন্ধ করুন" : "Close comparison"}
              className="rounded-md px-2 py-1 text-sm font-bold text-secondary transition hover:bg-white/5 hover:text-primary"
            >
              ✕ {bn ? "বন্ধ" : "Close"}
            </button>
          </div>
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-subtle">
                <th className="w-36 px-4 py-3 text-xs font-bold uppercase tracking-wider text-secondary">
                  {bn ? "স্পেক" : "Spec"}
                </th>
                {vehicles.map((vehicle) => (
                  <th key={vehicle.slug} className="px-4 py-3">
                    <Link
                      href={`/cars/${vehicle.slug}`}
                      className="text-primary underline-offset-2 hover:text-crimson-hover hover:underline"
                    >
                      {vehicle.year} {vehicle.make} {vehicle.model}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.label}
                  className="border-b border-subtle/60 last:border-b-0"
                >
                  <th className="px-4 py-3 align-top text-xs font-bold uppercase tracking-wider text-secondary">
                    {row.label}
                  </th>
                  {vehicles.map((vehicle) => (
                    <td
                      key={vehicle.slug}
                      className="px-4 py-3 align-top text-primary tabular-nums"
                    >
                      {row.value(vehicle)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-3 rounded-lg border border-subtle bg-elevated px-4 py-3 shadow-2xl">
        <span className="shrink-0 text-sm font-bold text-primary">
          {bn ? `তুলনা ${vehicles.length}/${MAX_COMPARE} টি গাড়ি` : `Compare ${vehicles.length}/${MAX_COMPARE} Vehicles`}
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
          {vehicles.map((vehicle) => (
            <Link
              key={vehicle.slug}
              href={`/cars/${vehicle.slug}`}
              className="flex shrink-0 items-center gap-2 rounded-md border border-subtle bg-surface px-2 py-1.5 text-xs font-semibold text-primary transition hover:border-crimson"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded bg-canvas text-[11px] font-extrabold text-crimson"
              >
                {vehicle.model.charAt(0)}
              </span>
              <span className="whitespace-nowrap">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </span>
            </Link>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          className="shrink-0 rounded-md bg-crimson px-3 py-2 text-xs font-extrabold text-white transition hover:bg-crimson-hover"
        >
          {expanded ? (bn ? "লুকান" : "Hide") : (bn ? "বড় করুন" : "Expand")}
        </button>
        <button
          type="button"
          onClick={() => {
            clearCompare();
            setExpanded(false);
          }}
          className="shrink-0 rounded-md px-2 py-2 text-xs font-bold text-secondary transition hover:bg-white/5 hover:text-primary"
        >
          {bn ? "মুছুন" : "Clear"}
        </button>
      </div>
    </div>
  );
}
