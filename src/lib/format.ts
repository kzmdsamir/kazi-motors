/**
 * Formatting helpers — BDT (South Asian grouping), Dhaka dates, ratings.
 *
 * BDT rule (kz-motors-design-system skill §2): South Asian grouping,
 * e.g. 620000 -> "৳ 6,20,000". Never Western grouping ("৳ 620,000").
 */

const bdtFormatter = new Intl.NumberFormat("en-IN");

/** 620000 -> "৳ 6,20,000" */
export function formatBDT(n: number): string {
  return `৳ ${bdtFormatter.format(n)}`;
}

const dhakaDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/**
 * Format an ISO date/datetime as a Dhaka-local date, e.g. "10 Nov 2026".
 * Date-only input ("2026-11-10") is read as UTC midnight so the
 * Asia/Dhaka conversion never shifts it to the previous day.
 */
export function formatDateDhaka(iso: string): string {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00Z` : iso;
  return dhakaDateFormatter.format(new Date(normalized));
}

/** 4.4 / 17 -> "4.4 (17)"; nulls -> "Not rated". */
export function formatRating(v: number | null, c: number | null): string {
  if (v === null || c === null) return "Not rated";
  return `${v.toFixed(1)} (${c})`;
}
