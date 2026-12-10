import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePortalIdentity, requireShowroom } from "@/lib/server/portal";
import { PortalForm } from "@/components/portal/PortalForm";
import { CONTENT } from "@/lib/admin-config";
import { formatBDT, formatTimestampDhaka } from "@/lib/format";
import { WHATSAPP_LINK } from "@/lib/config/contact";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Showroom Portal | KZ MOTORS",
  robots: { index: false, follow: false },
};
export default async function ShowroomPortal({
  searchParams,
}: {
  searchParams: Promise<{ showroom?: string; edit?: string; page?: string }>;
}) {
  const search = await searchParams;
  let identity;
  try {
    identity = await requirePortalIdentity();
  } catch {
    redirect("/login?next=/dashboard/showroom");
  }
  const { db, user } = identity;
  const [members, invites] = await Promise.all([
    db
      .from("showroom_members")
      .select("id,showroom_id,member_role")
      .eq("profile_id", user.id)
      .eq("active", true),
    db
      .from("showroom_invitations")
      .select("id,showroom_id,member_role,expires_at")
      .eq("profile_id", user.id)
      .eq("state", "pending")
      .gt("expires_at", new Date().toISOString()),
  ]);
  const selected = search.showroom || members.data?.[0]?.showroom_id;
  let access = null;
  try {
    if (selected) access = await requireShowroom(selected);
  } catch {
    /* Never fall back to another tenant on a forged selection. */
  }
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(search.page || "1") || 1),
  );
  const base = `/dashboard/showroom?showroom=${encodeURIComponent(selected || "")}`;
  const vehicleCols = [
    "id",
    "updated_at",
    ...CONTENT.vehicles.fields.map((f) => f.key),
  ].join(",");
  const [profile, inventory, inquiries] = access
    ? await Promise.all([
        db
          .from("showrooms")
          .select("id,name,hours,address,phone,updated_at")
          .eq("id", selected)
          .maybeSingle(),
        db
          .from("vehicles")
          .select("id,slug,make,model,year,asking_price,status,updated_at", {
            count: "exact",
          })
          .eq("showroom_id", selected)
          .order("updated_at", { ascending: false })
          .range((page - 1) * 20, page * 20 - 1),
        db
          .from("inquiries")
          .select(
            "id,kind,buyer_name,buyer_phone,message,workflow_status,updated_at",
            { count: "exact" },
          )
          .eq("portal_showroom_id", selected)
          .order("updated_at", { ascending: false })
          .range((page - 1) * 20, page * 20 - 1),
      ])
    : [null, null, null];
  let record: Record<string, unknown> | null = null;
  let editError = false;
  if (access && search.edit && search.edit !== "new") {
    const result = await db
      .from("vehicles")
      .select(vehicleCols)
      .eq("id", search.edit)
      .eq("showroom_id", selected)
      .maybeSingle();
    record = result.data as unknown as Record<string, unknown> | null;
    editError = !!result.error || !record;
  }
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 text-primary">
      <h1 className="text-3xl font-bold">Showroom portal</h1>
      <p className="mt-3 text-secondary">
        Private, invitation-only workspace. Buyer contact remains via KZ MOTORS
        WhatsApp. No online payments.
      </p>
      <nav aria-label="Portal sections" className="my-5 flex flex-wrap gap-4">
        <a href="#inventory">Inventory</a>
        <a href="#inquiries">Inbox</a>
        <a href="#profile">Profile</a>
        <Link href="/">Public site</Link>
      </nav>
      {(members.error || invites.error) && (
        <p role="alert">
          Portal access unavailable. Reviewed migration 0006 and permissions are
          required. No sample records are shown.
        </p>
      )}
      {!!invites.data?.length && (
        <section>
          <h2 className="text-xl font-bold">Pending invitations</h2>
          {invites.data.map((inv) => (
            <div key={inv.id} className="my-3 rounded border border-subtle p-4">
              <p>
                Showroom {inv.showroom_id} · {inv.member_role} · expires{" "}
                {formatTimestampDhaka(inv.expires_at)} BST
              </p>
              <PortalForm kind="accept" record={inv} />
            </div>
          ))}
        </section>
      )}
      <form className="my-5 flex flex-wrap gap-3">
        <label>
          Workspace
          <select
            name="showroom"
            className="ml-3 max-w-full rounded border border-subtle bg-canvas p-2"
            defaultValue={selected || ""}
          >
            <option value="">Select invited showroom</option>
            {members.data?.map((m) => (
              <option key={m.id} value={m.showroom_id}>
                {m.showroom_id} · {m.member_role}
              </option>
            ))}
          </select>
        </label>
        <button className="rounded border border-subtle px-4 py-2">
          Open workspace
        </button>
      </form>
      {!access ? (
        <p className="rounded border border-subtle p-5">
          No approved access to this workspace. Ask KZ MOTORS for an invitation
          to your existing account; accepting an invitation is the only claim
          flow. No inventory or inbox is shown.
        </p>
      ) : (
        <>
          <h2 className="text-2xl font-bold">
            {profile?.data?.name || "Showroom workspace"}
          </h2>
          <p className="mt-2">
            {access.owner
              ? "Owner: inventory, inbox and private profile editing."
              : "Staff: inventory and inbox. Profile changes require the showroom owner."}
          </p>
          <section id="inventory" className="mt-8">
            <h2 className="text-xl font-bold">Inventory</h2>
            <p className="mt-2">
              {inventory?.error
                ? "Inventory unavailable."
                : `${inventory?.count ?? 0} vehicle records in this workspace.`}
            </p>
            <Link
              className="my-4 inline-block rounded border px-4 py-2"
              href={`${base}&edit=new#inventory`}
            >
              Add vehicle
            </Link>
            {!inventory?.error && !inventory?.data?.length && (
              <p>
                No vehicles yet. No sample listings or activity are included.
              </p>
            )}
            <ul className="space-y-3">
              {inventory?.data?.map((v) => (
                <li className="rounded border border-subtle p-4" key={v.id}>
                  <Link
                    className="underline"
                    href={`${base}&edit=${v.id}#inventory`}
                  >
                    {v.year} {v.make} {v.model}
                  </Link>{" "}
                  · {formatBDT(v.asking_price)} · {v.status}
                </li>
              ))}
            </ul>
            {search.edit === "new" ? (
              <PortalForm key="new" kind="vehicle" showroom={selected} />
            ) : record && !editError ? (
              <PortalForm
                key={String(record.id) + record.updated_at}
                kind="vehicle"
                showroom={selected}
                record={record}
              />
            ) : (
              search.edit && (
                <p role="alert">
                  Vehicle not found in this workspace. Editing disabled.
                </p>
              )
            )}
            <p className="mt-4 text-sm text-secondary">
              Photo uploads/review remain managed by KZ MOTORS; this portal does
              not upload or delete images. Leave unknown specs blank. Archive
              hides a listing without deleting it.
            </p>
          </section>
          <section id="inquiries" className="mt-8">
            <h2 className="text-xl font-bold">Private inbox</h2>
            <p>
              {inquiries?.error
                ? "Inbox unavailable."
                : `${inquiries?.count ?? 0} inquiries routed to this workspace.`}
            </p>
            <p className="mt-2 text-sm text-secondary">
              Buyer details are private and only for responding to the inquiry.
              Webhook delivery is separate; saved does not mean delivered.
            </p>
            {!inquiries?.error && !inquiries?.data?.length && (
              <p className="mt-4">No inquiries yet.</p>
            )}
            {inquiries?.data?.map((i) => (
              <article
                key={i.id}
                className="mt-4 rounded border border-subtle p-4"
              >
                <h3 className="font-bold">
                  {i.kind} · {i.buyer_name || "Name not stated"}
                </h3>
                <p>{i.buyer_phone || "Phone not stated"}</p>
                <p className="whitespace-pre-wrap break-words">{i.message}</p>
                <PortalForm kind="inquiry" showroom={selected} record={i} />
              </article>
            ))}
          </section>
          <nav className="my-6 flex gap-5" aria-label="Workspace pagination">
            {page > 1 && (
              <Link href={`${base}&page=${page - 1}`}>Previous page</Link>
            )}
            {Math.max(inventory?.count || 0, inquiries?.count || 0) >
              page * 20 && (
              <Link href={`${base}&page=${page + 1}`}>Next page</Link>
            )}
          </nav>
          <section id="profile" className="mt-8">
            <h2 className="text-xl font-bold">Showroom profile</h2>
            <p className="mt-2">
              Phone and exact address remain private. Listing status, area,
              slug, ratings and images are managed by KZ MOTORS.
            </p>
            {profile?.error || !profile?.data ? (
              <p role="alert">Profile unavailable.</p>
            ) : access.owner ? (
              <PortalForm
                kind="profile"
                showroom={selected}
                key={profile.data.updated_at}
                record={profile.data}
              />
            ) : (
              <p className="mt-4">
                Only the showroom owner can edit the profile.
              </p>
            )}
          </section>
        </>
      )}
      <a className="mt-8 inline-block underline" href={WHATSAPP_LINK}>
        Contact KZ MOTORS on WhatsApp
      </a>
    </main>
  );
}
