import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCountsAsync } from "@/lib/data";
import { createClient, getCurrentRole } from "@/lib/supabase/server";
import { WHATSAPP_LINK } from "@/lib/config/contact";

export const metadata: Metadata = {
  title: "Showroom Dashboard | KZ MOTORS",
  description:
    "Showroom owner portal for KZ MOTORS — signed-in-only. The live Supabase database is connected; owner features are still a preview.",
  robots: { index: false, follow: false },
};

const NAV = [
  { id: "overview", label: "Overview" },
  { id: "inventory", label: "Inventory" },
  { id: "auctions", label: "Auctions" },
  { id: "inquiries", label: "Inquiries" },
  { id: "settings", label: "Settings" },
] as const;

/** Fields an owner will be able to edit once accounts exist — read-only list, not a form. */
const EDITABLE_LATER = [
  { field: "Showroom name", note: "As listed in the directory" },
  { field: "Street address", note: "Kept private (sheet/database only) — never shown to buyers" },
  { field: "Business hours", note: "Opening and closing times" },
  { field: "Phone number", note: "Kept private — buyer contact goes through KZ Motors WhatsApp" },
  { field: "Logo", note: "Circular logo shown on the storefront" },
];

export default async function ShowroomDashboardPage() {
  // Defence in depth (the middleware already gates this route): the
  // portal preview is for signed-in users only.
  const supabase = await createClient();
  if (!supabase) redirect("/login?next=/dashboard/showroom");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/showroom");

  if (!(await getCurrentRole(supabase))) redirect("/login?next=/dashboard/showroom");

  const counts = await getCountsAsync();

  return (
    <main className="min-h-screen bg-canvas text-primary">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-widest text-crimson">
          KZ Motors · Showroom Portal
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Showroom Dashboard
        </h1>

        {/* Honest preview banner */}
        <div className="mt-6 rounded-lg border border-amber-500/40 bg-amber-500/10 px-5 py-4">
          <p className="text-sm font-bold text-amber-300">
            Preview — signed in, owner features coming
          </p>
          <p className="mt-1 text-sm leading-relaxed text-primary/90">
            This portal is signed-in-only and the live Supabase database
            is connected. Owner features (tenant isolation, per-showroom
            inventory and inbox) are still a preview — no showroom&apos;s
            private data is shown here, and nothing on this page can edit
            a real showroom.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Navigation rail */}
          <nav
            aria-label="Showroom portal sections"
            className="lg:col-span-3"
          >
            <ul className="flex gap-2 overflow-x-auto lg:sticky lg:top-4 lg:flex-col lg:overflow-visible">
              {NAV.map((item) => (
                <li key={item.id} className="shrink-0">
                  <a
                    href={`#${item.id}`}
                    className="block rounded-md border border-subtle bg-surface px-4 py-2.5 text-sm font-bold text-secondary transition hover:border-crimson/60 hover:text-primary"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 hidden text-xs leading-relaxed text-muted lg:block">
              Sections jump to the matching part of this page. Each one shows
              real content or an honest empty state.
            </p>
          </nav>

          <div className="space-y-10 lg:col-span-9">
            {/* Overview */}
            <section
              id="overview"
              aria-labelledby="overview-heading"
              className="scroll-mt-4"
            >
              <h2 id="overview-heading" className="text-lg font-bold">
                Overview
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-subtle bg-surface p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Vehicles in this portal
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tabular-nums">0</p>
                  <p className="mt-1 text-xs text-muted">
                    No portal inventory yet
                  </p>
                </div>
                <div className="rounded-lg border border-subtle bg-surface p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Live auctions
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tabular-nums">
                    {counts.liveAuctions}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    No auctions running
                  </p>
                </div>
                <div className="rounded-lg border border-subtle bg-surface p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Pending inquiries
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tabular-nums">0</p>
                  <p className="mt-1 text-xs text-muted">
                    No inquiry system yet
                  </p>
                </div>
                <div className="rounded-lg border border-subtle bg-surface p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Showrooms on KZ Motors
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tabular-nums">
                    {counts.showrooms}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Whole directory, for reference
                  </p>
                </div>
              </div>
            </section>

            {/* Inventory */}
            <section
              id="inventory"
              aria-labelledby="inventory-heading"
              className="scroll-mt-4 rounded-lg border border-subtle bg-surface p-6"
            >
              <h2 id="inventory-heading" className="text-lg font-bold">
                Inventory
              </h2>
              <div className="mt-4 overflow-x-auto rounded-lg border border-subtle">
                <table className="w-full min-w-[480px] border-collapse bg-canvas text-left text-sm">
                  <thead>
                    <tr className="border-b border-subtle bg-elevated text-xs uppercase tracking-wider text-muted">
                      <th scope="col" className="px-4 py-3 font-semibold">Vehicle</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Asking price</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-10 text-center text-sm text-secondary"
                      >
                        No vehicles listed under this portal yet — listings
                        are managed through the KZ Motors team on WhatsApp.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-live px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
              >
                List a car on WhatsApp
              </a>
            </section>

            {/* Auctions */}
            <section
              id="auctions"
              aria-labelledby="auctions-heading"
              className="scroll-mt-4 rounded-lg border border-subtle bg-surface p-6"
            >
              <h2 id="auctions-heading" className="text-lg font-bold">
                Auctions
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-secondary">
                No auctions from this portal yet. When live auctions open,
                this showroom&apos;s running and scheduled auctions will be
                listed here, with real countdowns and bid counts.
              </p>
              <Link
                href="/auctions"
                className="mt-4 inline-flex rounded-md border border-subtle bg-elevated px-4 py-2.5 text-sm font-bold text-primary transition hover:border-crimson/60"
              >
                View the auctions page
              </Link>
            </section>

            {/* Inquiries */}
            <section
              id="inquiries"
              aria-labelledby="inquiries-heading"
              className="scroll-mt-4 rounded-lg border border-subtle bg-surface p-6"
            >
              <h2 id="inquiries-heading" className="text-lg font-bold">
                Inquiries
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-secondary">
                <span className="font-bold text-primary tabular-nums">0</span>{" "}
                inquiries. Buyer messages sent through WhatsApp go straight
                to the KZ Motors team for now; a per-showroom inbox arrives
                with owner accounts.
              </p>
            </section>

            {/* Settings / profile */}
            <section
              id="settings"
              aria-labelledby="settings-heading"
              className="scroll-mt-4 rounded-lg border border-subtle bg-surface p-6"
            >
              <h2 id="settings-heading" className="text-lg font-bold">
                Settings &amp; Profile
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-secondary">
                Owner accounts with tenant isolation are still being built
                — once they are live, a showroom owner will be able to edit
                these fields for their own showroom only. They are shown
                here as a read-only list — nothing here saves anything.
              </p>
              <dl className="mt-5 space-y-3">
                {EDITABLE_LATER.map((item) => (
                  <div
                    key={item.field}
                    className="flex flex-col gap-1 rounded-lg border border-subtle bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <dt className="text-sm font-bold text-primary">
                      {item.field}
                    </dt>
                    <dd className="text-sm text-muted">
                      {item.note} · Not editable yet
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
