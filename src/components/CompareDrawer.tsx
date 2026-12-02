"use client";

import { useState } from "react";
import Link from "next/link";
import { getVehicles } from "@/lib/data";
import { formatBDT } from "@/lib/format";
import {
  MAX_COMPARE,
  clearCompare,
  useCompareIds,
} from "@/lib/compare";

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
  const ids = useCompareIds();
  const [expanded, setExpanded] = useState(false);

  if (ids.length === 0) return null;

  const vehicles = getVehicles().filter((vehicle) =>
    ids.includes(vehicle.slug),
  );
  if (vehicles.length === 0) return null;

  const rows: { label: string; value: (v: (typeof vehicles)[number]) => string }[] = [
    {
      label: "Asking Price",
      value: (v) => formatBDT(v.askingPrice),
    },
    {
      label: "Model / Reg Year",
      value: (v) => `${v.year} ${v.make} ${v.model} · Reg ${v.regYear}`,
    },
    {
      label: "Mileage",
      value: (v) =>
        v.mileageKm === null
          ? "Not stated"
          : `${v.mileageKm.toLocaleString("en-IN")} km`,
    },
    {
      label: "Engine CC",
      value: (v) => `${v.engineCc} CC`,
    },
    {
      label: "Fuel & Transmission",
      value: (v) =>
        `${v.fuel}${v.transmission ? ` · ${v.transmission}` : " · Not stated"}`,
    },
    {
      label: "Condition",
      value: (v) => v.condition,
    },
    {
      label: "Papers status",
      value: (v) => v.papers,
    },
    {
      label: "Location",
      value: (v) => v.location,
    },
    {
      label: "Seller",
      value: (v) => v.seller,
    },
  ];

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-3xl sm:-translate-x-1/2">
      {expanded && (
        <div className="mb-3 max-h-[70vh] overflow-auto rounded-lg border border-[#262B35] bg-[#1C2028] shadow-2xl">
          <div className="sticky top-0 flex items-center justify-between border-b border-[#262B35] bg-[#1C2028] px-4 py-3">
            <h2 className="text-sm font-bold text-[#F8FAFC]">
              Compare {vehicles.length}/{MAX_COMPARE} Vehicles
            </h2>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close comparison"
              className="rounded-md px-2 py-1 text-sm font-bold text-[#9CA3AF] transition hover:bg-white/5 hover:text-[#F8FAFC]"
            >
              ✕ Close
            </button>
          </div>
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#262B35]">
                <th className="w-36 px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
                  Spec
                </th>
                {vehicles.map((vehicle) => (
                  <th key={vehicle.slug} className="px-4 py-3">
                    <Link
                      href={`/cars/${vehicle.slug}`}
                      className="text-[#F8FAFC] underline-offset-2 hover:text-[#FF2E3B] hover:underline"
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
                  className="border-b border-[#262B35]/60 last:border-b-0"
                >
                  <th className="px-4 py-3 align-top text-xs font-bold uppercase tracking-wider text-[#9CA3AF]">
                    {row.label}
                  </th>
                  {vehicles.map((vehicle) => (
                    <td
                      key={vehicle.slug}
                      className="px-4 py-3 align-top text-[#F8FAFC] tabular-nums"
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

      <div className="flex items-center gap-3 rounded-lg border border-[#262B35] bg-[#1C2028] px-4 py-3 shadow-2xl">
        <span className="shrink-0 text-sm font-bold text-[#F8FAFC]">
          Compare {vehicles.length}/{MAX_COMPARE} Vehicles
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
          {vehicles.map((vehicle) => (
            <Link
              key={vehicle.slug}
              href={`/cars/${vehicle.slug}`}
              className="flex shrink-0 items-center gap-2 rounded-md border border-[#262B35] bg-[#13161B] px-2 py-1.5 text-xs font-semibold text-[#F8FAFC] transition hover:border-[#E61E2A]"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded bg-[#0B0D10] text-[11px] font-extrabold text-[#E61E2A]"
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
          className="shrink-0 rounded-md bg-[#E61E2A] px-3 py-2 text-xs font-extrabold text-white transition hover:bg-[#FF2E3B]"
        >
          {expanded ? "Hide" : "Expand"}
        </button>
        <button
          type="button"
          onClick={() => {
            clearCompare();
            setExpanded(false);
          }}
          className="shrink-0 rounded-md px-2 py-2 text-xs font-bold text-[#9CA3AF] transition hover:bg-white/5 hover:text-[#F8FAFC]"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
