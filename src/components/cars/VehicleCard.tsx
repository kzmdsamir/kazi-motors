"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Vehicle } from "@/lib/types";
import { formatCC, formatBDT } from "@/lib/format";
import { vehicleInquiryLink } from "@/lib/whatsapp";
import { toggleCompare, useCompareIds } from "@/lib/compare";
import { toggleWatchlist, useWatchlistIds } from "@/lib/watchlist";
import { useLanguage } from "@/context/AppContext";

/**
 * Vehicle card — skill §3E: a 3:2 photo frame when verified photos exist
 * (first photo as the thumbnail), otherwise the honest monogram tile with
 * a plain "Photos coming soon" label. No external image URLs.
 *
 * The whole card links to /cars/[slug]; the watchlist star and the
 * compare checkbox stop propagation so they never trigger navigation.
 */
export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const compareIds = useCompareIds();
  const watchlistIds = useWatchlistIds();
  const compared = compareIds.includes(vehicle.slug);
  const watchlisted = watchlistIds.includes(vehicle.slug);
  // Papers line: Succeed -> "Tax token expired 1 Jun 2026" (first clause
  // of `papers`, amber); Probox -> "Papers all updated".
  const papersLine = vehicle.taxTokenExpired
    ? vehicle.papers.split("—")[0].trim()
    : `${bn ? "কাগজপত্র" : "Papers"} ${vehicle.papers.toLowerCase()}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white transition hover:border-[#E61E2A]/50 hover:shadow-lg dark:border-[#262B35] dark:bg-[#13161B] dark:hover:border-[#E61E2A]/60">
      <Link
        href={`/cars/${vehicle.slug}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E61E2A]"
        aria-label={`${vehicle.year} ${vehicle.make} ${vehicle.model} — ${formatBDT(vehicle.askingPrice)}`}
      >
        {/* 3:2 media frame — first verified photo, or the honest monogram tile. */}
        <div className="relative flex aspect-[3/2] flex-col items-center justify-center overflow-hidden bg-[#0B0D10]">
          {vehicle.photos.length > 0 ? (
            <Image
              src={vehicle.photos[0].src}
              alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} — ${vehicle.photos[0].view}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition group-hover:scale-[1.02]"
            />
          ) : (
            <>
              <span
                aria-hidden="true"
                className="text-7xl font-extrabold tracking-tight text-[#E61E2A]"
              >
                {vehicle.model.charAt(0)}
              </span>
              <span className="mt-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9CA3AF]">
                {vehicle.make} {vehicle.model}
              </span>
              <span className="mt-1 rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-[#F8FAFC]">
                {bn ? "ছবি শীঘ্রই আসবে" : "Photos coming soon"}
              </span>
            </>
          )}

          {/* Top-left status pill */}
          <span className="absolute left-3 top-3 rounded bg-[#10B981] px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
            {bn ? "খালি আছে" : "Available"}
          </span>

          {/* Top-right compare checkbox */}
          <label
            className="absolute right-3 top-3 flex cursor-pointer items-center gap-1.5 rounded bg-[rgba(11,13,16,0.85)] px-2 py-1 text-[11px] font-bold text-[#F8FAFC] backdrop-blur-md"
            onClick={(event) => event.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={compared}
              onChange={() => toggleCompare(vehicle.slug)}
              onClick={(event) => event.stopPropagation()}
              aria-label={bn ? `তুলনা করুন ${vehicle.year} ${vehicle.make} ${vehicle.model}` : `Compare ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
              className="h-3.5 w-3.5 accent-[#E61E2A]"
            />
            {bn ? "তুলনা" : "Compare"}
          </label>

          {/* Bottom-left HUD pill */}
          <span className="absolute bottom-3 left-3 rounded bg-[rgba(11,13,16,0.85)] px-2.5 py-1.5 text-[13px] font-bold text-[#F8FAFC] tabular-nums backdrop-blur-md">
            {formatBDT(vehicle.askingPrice)}&nbsp;|&nbsp;{formatCC(vehicle.engineCc)} ·{" "}
            {vehicle.fuel}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {/* Title row + watchlist star */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-snug text-[#111827] dark:text-[#F8FAFC]">
            <Link
              href={`/cars/${vehicle.slug}`}
              className="hover:text-[#E61E2A] hover:underline hover:underline-offset-2"
            >
              {vehicle.year} {vehicle.make} {vehicle.model}
            </Link>
          </h3>
          <button
            type="button"
            onClick={() => toggleWatchlist(vehicle.slug)}
            aria-pressed={watchlisted}
            aria-label={
              watchlisted
                ? bn
                  ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ওয়াচলিস্ট থেকে সরান`
                  : `Remove ${vehicle.year} ${vehicle.make} ${vehicle.model} from watchlist`
                : bn
                  ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ওয়াচলিস্টে সংরক্ষণ করুন`
                  : `Save ${vehicle.year} ${vehicle.make} ${vehicle.model} to watchlist`
            }
            className="shrink-0 rounded-md p-1 text-xl leading-none transition hover:bg-black/5 dark:hover:bg-white/10"
          >
            <span
              aria-hidden="true"
              className={watchlisted ? "text-[#E61E2A]" : "text-[#9CA3AF]"}
            >
              {watchlisted ? "★" : "☆"}
            </span>
          </button>
        </div>

        {/* Inline badges */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="rounded bg-[#EA580C] px-2 py-0.5 text-[11px] font-extrabold text-white">
            {formatCC(vehicle.engineCc)}
          </span>
          <span className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-bold text-[#4B5563] dark:border-[#262B35] dark:bg-[#1C2028] dark:text-[#9CA3AF]">
            {vehicle.fuel}
          </span>
          <span className="rounded border border-[#E5E7EB] bg-[#F4F5F7] px-2 py-0.5 text-[11px] font-bold uppercase text-[#4B5563] dark:border-[#262B35] dark:bg-[#1C2028] dark:text-[#9CA3AF]">
            {vehicle.condition}
          </span>
        </div>

        {/* 2-line spec summary */}
        <p className="mt-2 text-[13px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          {vehicle.colour} · {bn ? "নিবন্ধন" : "Reg"} {vehicle.regYear ?? (bn ? "উল্লেখ নেই" : "Not stated")} · {vehicle.location}
        </p>
        <p
          className={`mt-0.5 text-[13px] leading-relaxed ${
            vehicle.taxTokenExpired
              ? "font-semibold text-[#F59E0B]"
              : "text-[#4B5563] dark:text-[#9CA3AF]"
          }`}
        >
          {papersLine}
        </p>

        {/* Footer line */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3 text-[13px] dark:border-[#262B35]">
          <span className="text-[#6B7280] dark:text-[#9CA3AF]">
            {vehicle.location} ·{" "}
            <span className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
              {vehicle.seller}
            </span>
          </span>
          <span className="shrink-0 font-extrabold text-[#111827] tabular-nums dark:text-[#F8FAFC]">
            {formatBDT(vehicle.askingPrice)}
          </span>
        </div>
      </div>
    </article>
  );
}

/**
 * Sticky action bar for /cars/[slug] — client component (share needs
 * navigator.share / clipboard). Asking price, emerald WhatsApp Inquiry
 * (vehicleInquiryLink), watchlist star, share with clipboard fallback.
 * Exported from this file so the detail page needs no extra module.
 */
export function VehicleActionBar({ vehicle }: { vehicle: Vehicle }) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const watchlistIds = useWatchlistIds();
  const watchlisted = watchlistIds.includes(vehicle.slug);
  const [shareState, setShareState] = useState<"idle" | "shared" | "copied">(
    "idle",
  );

  const handleShare = async () => {
    const url = window.location.href;
    const title = bn
      ? `${vehicle.year} ${vehicle.make} ${vehicle.model} — ঢাকায় বিক্রয়ের জন্য`
      : `${vehicle.year} ${vehicle.make} ${vehicle.model} for sale in Dhaka`;
    const text = `${title} — ${formatBDT(vehicle.askingPrice)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        setShareState("shared");
        return;
      }
      throw new Error("Web Share API unavailable");
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setShareState("copied");
      } catch {
        // Clipboard unavailable — leave the button as-is; the URL is in
        // the address bar and the card link is copyable.
      }
    }
    window.setTimeout(() => setShareState("idle"), 2000);
  };

  return (
    <div className="z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md md:sticky md:top-[108px] dark:border-[#262B35] dark:bg-[#0B0D10]/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
            {vehicle.year} {vehicle.make} {vehicle.model}
          </p>
          <p className="text-lg font-extrabold text-[#111827] tabular-nums dark:text-[#F8FAFC]">
            {formatBDT(vehicle.askingPrice)}
            <span className="ml-2 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
              {bn ? "চাওয়া দাম" : "Asking price"}
            </span>
          </p>
        </div>
        <a
          href={vehicleInquiryLink(vehicle)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-[#10B981] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#059669]"
        >
          {bn ? "WhatsApp-এ জিজ্ঞাসা" : "WhatsApp Inquiry"}
        </a>
        <button
          type="button"
          onClick={() => toggleWatchlist(vehicle.slug)}
          aria-pressed={watchlisted}
          aria-label={
            watchlisted
              ? bn ? "ওয়াচলিস্ট থেকে সরান" : "Remove from watchlist"
              : bn ? "ওয়াচলিস্টে সংরক্ষণ করুন" : "Save to watchlist"
          }
          className="rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-lg leading-none transition hover:border-[#E61E2A] dark:border-[#262B35]"
        >
          <span
            aria-hidden="true"
            className={watchlisted ? "text-[#E61E2A]" : "text-[#9CA3AF]"}
          >
            {watchlisted ? "★" : "☆"}
          </span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-sm font-bold text-[#4B5563] transition hover:border-[#E61E2A] hover:text-[#E61E2A] dark:border-[#262B35] dark:text-[#9CA3AF]"
        >
          {shareState === "copied"
            ? bn ? "লিংক কপি হয়েছে" : "Link copied"
            : shareState === "shared"
              ? bn ? "শেয়ার হয়েছে" : "Shared"
              : bn ? "শেয়ার" : "Share"}
        </button>
      </div>
    </div>
  );
}
