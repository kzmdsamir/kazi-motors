import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getShowroomsAsync } from "@/lib/data";
import { ShowroomCard } from "@/components/showrooms/ShowroomCard";
import { SearchFilters } from "./SearchFilters";
import { T } from "@/components/T";
import { WaLink } from "@/components/WaLink";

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

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Car showrooms in Uttara, Dhaka",
            numberOfItems: filtered.length,
            itemListElement: filtered.map((sh, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${SITE}/showrooms/${sh.slug}`,
              name: sh.name,
            })),
          }),
        }}
      />
      {/* Directory hero */}
      <section className="bg-tech-grid relative overflow-hidden border-b border-subtle">
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-widest text-crimson">
            <T en="KZ Motors · Uttara, Dhaka" bn="KZ Motors · উত্তরা, ঢাকা" />
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            <T en="Showrooms in Uttara" bn="উত্তরার শোরুম" />
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-secondary">
            <T
              en={
                <>
                  A real directory of {all.length} car showrooms across Uttara
                  sectors, compiled from Google Maps data (November 2026).
                  Names, sectors, types, Google ratings and opening hours are
                  shown exactly as listed — no showroom here has cars listed
                  with us yet. Phone numbers and street addresses are never
                  published; enquiries about any showroom go through KZ MOTORS
                  on WhatsApp.
                </>
              }
              bn={
                <>
                  Google Maps তথ্য (নভেম্বর ২০২৬) থেকে সংকলিত উত্তরার সেক্টরজুড়ে{" "}
                  {all.length}টি গাড়ি শোরুমের বাস্তব ডিরেক্টরি। নাম, সেক্টর, ধরন,
                  Google রেটিং ও খোলার সময় ঠিক যেমন তেমনই দেখানো হয় — এখানে কোনো
                  শোরুমের আমাদের সাথে গাড়ি তালিকাভুক্ত নেই। ফোন নম্বর ও ঠিকানা
                  কখনো প্রকাশ করা হয় না; যেকোনো শোরুম সম্পর্কে অনুসন্ধান KZ
                  MOTORS-এর WhatsApp-এ যায়।
                </>
              }
            />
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
            {filtering ? (
              <T en={`${filtered.length} of ${all.length} showrooms`} bn={`${filtered.length} / ${all.length} শোরুম`} />
            ) : (
              <T en={`${all.length} showrooms`} bn={`${all.length} শোরুম`} />
            )}
          </h2>
          {filtering ? (
            <p className="text-sm text-muted">
              {q ? (
                <T
                  en={<>Matching “<span className="text-primary">{q}</span>”</>}
                  bn={<>মিলিয়েছে “<span className="text-primary">{q}</span>”</>}
                />
              ) : null}
              {q && sector !== "All" ? <T en=" in " bn=" " /> : null}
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
            <p className="text-lg font-bold">
              <T en="No showrooms match your search" bn="আপনার অনুসন্ধানে কোনো শোরুম মেলেনি" />
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
              <T
                en={
                  <>
                    Try a different name or sector — or clear the filters to see
                    all {all.length} showrooms in the directory.
                  </>
                }
                bn={
                  <>
                    অন্য নাম বা সেক্টর দিয়ে চেষ্টা করুন — অথবা ফিল্টার মুছে ডিরেক্টরির
                    সব {all.length}টি শোরুম দেখুন।
                  </>
                }
              />
            </p>
            <Link
              href="/showrooms"
              className="mt-6 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
            >
              <T en={`Show all ${all.length} showrooms`} bn={`সব ${all.length}টি শোরুম দেখুন`} />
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
          <h2 className="text-xl font-bold">
            <T en="Run a showroom in Uttara?" bn="উত্তরায় শোরুম চালান?" />
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-secondary">
            <T
              en={
                <>
                  List your showroom on KZ MOTORS and reach buyers across Dhaka.
                  Message us on WhatsApp with your showroom name, address and
                  phone number and our team will add you to the directory.
                </>
              }
              bn={
                <>
                  KZ MOTORS-এ আপনার শোরুমের তালিকা দিন এবং ঢাকাজুড়ে ক্রেতাদের
                  কাছে পৌঁছান। শোরুমের নাম, ঠিকানা ও ফোন নম্বরসহ WhatsApp-এ
                  বার্তা দিন — আমাদের টিম ডিরেক্টরিতে যোগ করবে।
                </>
              }
            />
          </p>
          <WaLink
            en="Hello KZ MOTORS, I would like to list my showroom on your website. My showroom name is: "
            bn="স্বাগতম KZ MOTORS, আমি আমার শোরুম আপনার ওয়েবসাইটে তালিকাভুক্ত করতে চাই। আমার শোরুমের নাম: "
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-live px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
          >
            <T en="List your showroom on WhatsApp" bn="WhatsApp-এ শোরুম তালিকাভুক্ত করুন" />
          </WaLink>
        </div>
      </section>
    </main>
  );
}
