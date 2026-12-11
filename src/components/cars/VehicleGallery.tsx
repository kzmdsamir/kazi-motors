"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { VehiclePhoto } from "@/lib/types";
import { useLanguage } from "@/context/AppContext";

/**
 * Categorised photo gallery (skill §3H: 1 large hero + mosaic grid
 * with All / Exterior / Interior tabs).
 *
 * Photos are the verified Succeed photos from the photo manifest
 * (~/workspace/kazi-motors/data/photo-manifest.json). Captions use the
 * manifest's `view` fields — the actual contents — never the Drive
 * filenames (two of those lie: "Side" is a dashboard interior,
 * "Rear" is a rear-seat interior). Vehicles with no photos render
 * nothing here; the detail page shows the honest "Photos coming soon"
 * tile instead.
 */
export function VehicleGallery({
  photos,
  title,
}: {
  photos: VehiclePhoto[];
  title: string;
}) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [tab, setTab] = useState<"all" | "exterior" | "interior">("all");
  const [index, setIndex] = useState(0);

  const filtered = useMemo(
    () => (tab === "all" ? photos : photos.filter((p) => p.category === tab)),
    [photos, tab],
  );
  const current = filtered[Math.min(index, filtered.length - 1)] ?? photos[0];
  const currentIndex = photos.indexOf(current);

  const counts = {
    all: photos.length,
    exterior: photos.filter((p) => p.category === "exterior").length,
    interior: photos.filter((p) => p.category === "interior").length,
  };

  const tabs: { id: "all" | "exterior" | "interior"; label: string }[] = [
    { id: "all", label: `${bn ? "সব" : "All"} (${counts.all})` },
    { id: "exterior", label: `${bn ? "বাইরের অংশ" : "Exterior"} (${counts.exterior})` },
    { id: "interior", label: `${bn ? "ভেতরের অংশ" : "Interior"} (${counts.interior})` },
  ];

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2" role="tablist" aria-label={bn ? "ছবির ধরন" : "Photo categories"}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setIndex(0);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              tab === t.id
                ? "bg-crimson text-white"
                : "border border-subtle bg-surface text-secondary hover:text-primary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Hero photo */}
      <div className="relative mt-4 aspect-[3/2] overflow-hidden rounded-lg bg-[#0B0D10] sm:aspect-[16/9]">
        <Image
          key={current.src}
          src={current.src}
          alt={`${title} — ${current.view}`}
          fill
          sizes="(max-width: 768px) 100vw, 1152px"
          className="object-cover"
          priority
        />
        <span className="absolute left-3 top-3 rounded bg-[#10B981] px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
          {bn ? "খালি আছে" : "Available"}
        </span>
        <span className="absolute bottom-3 left-3 rounded bg-[rgba(11,13,16,0.85)] px-2.5 py-1.5 text-[13px] font-bold text-[#F8FAFC] backdrop-blur-md">
          {current.view} · {bn ? `${currentIndex + 1}/${photos.length}` : `${currentIndex + 1} of ${photos.length}`}
        </span>
      </div>

      {/* Thumbnails */}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {filtered.map((photo) => {
          const i = photos.indexOf(photo);
          const active = photo.src === current.src;
          return (
            <button
              key={photo.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={bn ? `ছবি দেখুন ${i + 1}: ${photo.view}` : `Show photo ${i + 1}: ${photo.view}`}
              aria-pressed={active}
              className={`relative aspect-[4/3] overflow-hidden rounded-md transition ${
                active
                  ? "ring-2 ring-crimson"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={photo.src}
                alt={`${title} — ${photo.view}`}
                fill
                sizes="(max-width: 768px) 33vw, 220px"
                className="object-cover"
              />
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        {current.view} — {bn ? `ছবি ${currentIndex + 1}/${photos.length}` : `photo ${currentIndex + 1} of ${photos.length}`}.
      </p>
    </div>
  );
}
