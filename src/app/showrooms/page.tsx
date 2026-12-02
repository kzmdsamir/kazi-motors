import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getShowroomsAsync } from "@/lib/data";
import { waLink } from "@/lib/whatsapp";
import { ShowroomCard } from "@/components/showrooms/ShowroomCard";
import { SearchFilters } from "./SearchFilters";

export const metadata: Metadata = {
  title: "Showrooms in Uttara | KZ MOTORS",
  description:
    "Browse the real directory of 140 car showrooms across Uttara, Dhaka — names, sectors, types, Google ratings and opening hours, from Google Maps data (November 2026). No phone numbers or street addresses are published; enquiries go through KZ MOTORS on WhatsApp.",
  alternates: { canonical: "/showrooms" },
};

/** "Sector 12" sorts numerically; named areas alphabetically after them. */
function sortSectors(a: string, b: string): number {
  const num = (s: string) => {
    const m = /^Sector (\d+)$/.exec(s);
    return m ? Number(m[1]) : null;
  };
  const an = num(a);
  const bn = num(b);
  if (an !== null && bn !== null) return an - bn;
  if (an !== null) return -1;
  if (bn !== null) return 1;
  if (a === "Sector not stated") return 1;
  if (b === "Sector not stated") return -1;
  return a.localeCompare(b);
}

export default async function ShowroomsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; sector?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const q = (params.q ?? "").trim();
  const sector = (params.sector ?? "All").trim();

  const all = await getShowroomsAsync();
  const sectors = [...new Set(all.map((s) => s.sector))].sort(sortSectors);

  const qLower = q.toLowerCase();
  const filtered = all.filter((s) => {
    if (sector !== "All" && s.sector !== sector) return false;
    if (!qLower) return true;
    return (
      s.name.toLowerCase().includes(qLower) ||
      s.sector.toLowerCase().includes(qLower) ||
      s.type.toLowerCase().includes(qLower)
    );
  });

  const filtering = q !== "" || sector !== "All";

  return (
    <main className="min-h-screen bg-canvas text-primary">
      {/* Directory hero */}
      <section className="bg-tech-grid relative overflow-hidden border-b border-subtle">
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-widest text-crimson">
            KZ Motors · Uttara, Dhaka
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Showrooms in Uttara
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-secondary">
            A real directory of {all.length} car showrooms across Uttara
            sectors, compiled from Google Maps data (November 2026). Names,
            sectors, types, Google ratings and opening hours are shown
            exactly as listed — no showroom here has cars listed with us
            yet. Phone numbers and street addresses are never published;
            enquiries about any showroom go through KZ MOTORS on WhatsApp.
          </p>
          <div className="mt-7">
            <Suspense>
              <SearchFilters sectors={sectors} totalCount={filtered.length} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold tabular-nums">
            {filtering
              ? `${filtered.length} of ${all.length} showrooms`
              : `${all.length} showrooms`}
          </h2>
          {filtering ? (
            <p className="text-sm text-muted">
              {q ? (
                <>
                  Matching “<span className="text-primary">{q}</span>”
                </>
              ) : null}
              {q && sector !== "All" ? " in " : null}
              {sector !== "All" ? (
                <>
                  <span className="text-primary">{sector}</span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-lg border border-subtle bg-surface px-6 py-14 text-center">
            <p className="text-lg font-bold">No showrooms match your search</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
              Try a different name or sector — or clear the filters to
              see all {all.length} showrooms in the directory.
            </p>
            <Link
              href="/showrooms"
              className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
            >
              Show all {all.length} showrooms
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((showroom) => (
              <ShowroomCard key={showroom.slug} showroom={showroom} />
            ))}
          </div>
        )}

        {/* Real CTA: WhatsApp, prefilled — no dead "partner" form. */}
        <div className="mt-12 rounded-lg border border-subtle bg-surface px-6 py-8 text-center">
          <h2 className="text-xl font-bold">Run a showroom in Uttara?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-secondary">
            List your showroom on KZ MOTORS and reach buyers across Dhaka.
            Message us on WhatsApp with your showroom name, address and phone
            number and our team will add you to the directory.
          </p>
          <a
            href={waLink(
              "Hello KZ MOTORS, I would like to list my showroom on your website. My showroom name is: ",
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-live px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
          >
            List your showroom on WhatsApp
          </a>
        </div>
      </section>
    </main>
  );
}
