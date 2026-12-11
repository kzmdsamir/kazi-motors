import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePortalIdentity, requireShowroom } from "@/lib/server/portal";
import { PortalForm } from "@/components/portal/PortalForm";
import { CONTENT } from "@/lib/admin-config";
import { formatBDT, formatTimestampDhaka } from "@/lib/format";
import { WHATSAPP_LINK } from "@/lib/config/contact";
import { T } from "@/components/T";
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
      <h1 className="text-3xl font-bold"><T en="Showroom portal" bn="শোরুম পোর্টাল" /></h1>
      <p className="mt-3 text-secondary">
        <T
          en="Private, invitation-only workspace. Buyer contact remains via KZ MOTORS WhatsApp. No online payments."
          bn="ব্যক্তিগত, শুধু আমন্ত্রণে খোলা ওয়ার্কস্পেস। ক্রেতার যোগাযোগ KZ MOTORS WhatsApp-এ থাকে। অনলাইন পেমেন্ট নেই।"
        />
      </p>
      <nav aria-label="Portal sections" className="my-5 flex flex-wrap gap-4">
        <a href="#inventory"><T en="Inventory" bn="ইনভেন্টরি" /></a>
        <a href="#inquiries"><T en="Inbox" bn="ইনবক্স" /></a>
        <a href="#profile"><T en="Profile" bn="প্রোফাইল" /></a>
        <Link href="/"><T en="Public site" bn="পাবলিক সাইট" /></Link>
      </nav>
      {(members.error || invites.error) && (
        <p role="alert">
          <T
            en="Portal access unavailable. Reviewed migration 0006 and permissions are required. No sample records are shown."
            bn="পোর্টাল প্রবেশ অনুপলব্ধ। পর্যালোচিত মাইগ্রেশন 0006 ও অনুমতি প্রয়োজন। কোনো নমুনা রেকর্ড দেখানো হয় না।"
          />
        </p>
      )}
      {!!invites.data?.length && (
        <section>
          <h2 className="text-xl font-bold"><T en="Pending invitations" bn="অমীমাংসিত আমন্ত্রণ" /></h2>
          {invites.data.map((inv) => (
            <div key={inv.id} className="my-3 rounded border border-subtle p-4">
              <p>
                <T en="Showroom" bn="শোরুম" /> {inv.showroom_id} · {inv.member_role} · <T en="expires" bn="মেয়াদ" />{" "}
                {formatTimestampDhaka(inv.expires_at)} BST
              </p>
              <PortalForm kind="accept" record={inv} />
            </div>
          ))}
        </section>
      )}
      <form className="my-5 flex flex-wrap gap-3">
        <label>
          <T en="Workspace" bn="ওয়ার্কস্পেস" />
          <select
            name="showroom"
            className="ml-3 max-w-full rounded border border-subtle bg-canvas p-2"
            defaultValue={selected || ""}
          >
            <option value=""><T en="Select invited showroom" bn="আমন্ত্রিত শোরুম বেছে নিন" /></option>
            {members.data?.map((m) => (
              <option key={m.id} value={m.showroom_id}>
                {m.showroom_id} · {m.member_role}
              </option>
            ))}
          </select>
        </label>
        <button className="rounded border border-subtle px-4 py-2">
          <T en="Open workspace" bn="ওয়ার্কস্পেস খুলুন" />
        </button>
      </form>
      {!access ? (
        <p className="rounded border border-subtle p-5">
          <T
            en="No approved access to this workspace. Ask KZ MOTORS for an invitation to your existing account; accepting an invitation is the only claim flow. No inventory or inbox is shown."
            bn="এই ওয়ার্কস্পেসে অনুমোদিত প্রবেশ নেই। আপনার বিদ্যমান অ্যাকাউন্টে আমন্ত্রণের জন্য KZ MOTORS-কে জিজ্ঞাসা করুন; আমন্ত্রণ গ্রহণই একমাত্র দাবির প্রক্রিয়া। কোনো ইনভেন্টরি বা ইনবক্স দেখানো হয় না।"
          />
        </p>
      ) : (
        <>
          <h2 className="text-2xl font-bold">
            {profile?.data?.name || <T en="Showroom workspace" bn="শোরুম ওয়ার্কস্পেস" />}
          </h2>
          <p className="mt-2">
            {access.owner ? (
              <T en="Owner: inventory, inbox and private profile editing." bn="মালিক: ইনভেন্টরি, ইনবক্স ও ব্যক্তিগত প্রোফাইল সম্পাদনা।" />
            ) : (
              <T en="Staff: inventory and inbox. Profile changes require the showroom owner." bn="কর্মী: ইনভেন্টরি ও ইনবক্স। প্রোফাইল পরিবর্তনে শোরুম মালিক লাগবে।" />
            )}
          </p>
          <section id="inventory" className="mt-8">
            <h2 className="text-xl font-bold"><T en="Inventory" bn="ইনভেন্টরি" /></h2>
            <p className="mt-2">
              {inventory?.error ? (
                <T en="Inventory unavailable." bn="ইনভেন্টরি অনুপলব্ধ।" />
              ) : (
                <T
                  en={`${inventory?.count ?? 0} vehicle records in this workspace.`}
                  bn={`এই ওয়ার্কস্পেসে ${inventory?.count ?? 0} টি গাড়ির রেকর্ড।`}
                />
              )}
            </p>
            <Link
              className="my-4 inline-block rounded border px-4 py-2"
              href={`${base}&edit=new#inventory`}
            >
              <T en="Add vehicle" bn="গাড়ি যোগ করুন" />
            </Link>
            {!inventory?.error && !inventory?.data?.length && (
              <p>
                <T en="No vehicles yet. No sample listings or activity are included." bn="এখনো কোনো গাড়ি নেই। কোনো নমুনা তালিকা বা কার্যক্রম দেওয়া হয় না।" />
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
                  <T en="Vehicle not found in this workspace. Editing disabled." bn="এই ওয়ার্কস্পেসে গাড়ি পাওয়া যায়নি। সম্পাদনা বন্ধ।" />
                </p>
              )
            )}
            <p className="mt-4 text-sm text-secondary">
              <T
                en="Photo uploads/review remain managed by KZ MOTORS; this portal does not upload or delete images. Leave unknown specs blank. Archive hides a listing without deleting it."
                bn="ছবি আপলোড/পর্যালোচনা KZ MOTORS পরিচালনা করে; এই পোর্টাল ছবি আপলোড বা মুছে না। অজানা স্পেক খালি রাখুন। আর্কাইভ তালিকা লুকায়, মুছে না।"
              />
            </p>
          </section>
          <section id="inquiries" className="mt-8">
            <h2 className="text-xl font-bold"><T en="Private inbox" bn="ব্যক্তিগত ইনবক্স" /></h2>
            <p>
              {inquiries?.error ? (
                <T en="Inbox unavailable." bn="ইনবক্স অনুপলব্ধ।" />
              ) : (
                <T
                  en={`${inquiries?.count ?? 0} inquiries routed to this workspace.`}
                  bn={`এই ওয়ার্কস্পেসে ${inquiries?.count ?? 0} টি অনুসন্ধান এসেছে।`}
                />
              )}
            </p>
            <p className="mt-2 text-sm text-secondary">
              <T
                en="Buyer details are private and only for responding to the inquiry. Webhook delivery is separate; saved does not mean delivered."
                bn="ক্রেতার তথ্য ব্যক্তিগত এবং শুধু অনুসন্ধানের উত্তর দিতে ব্যবহার হয়। ওয়েবহুক ডেলিভারি আলাদা; সংরক্ষিত মানে ডেলিভার হয়েছে না।"
              />
            </p>
            {!inquiries?.error && !inquiries?.data?.length && (
              <p className="mt-4"><T en="No inquiries yet." bn="এখনো কোনো অনুসন্ধান নেই।" /></p>
            )}
            {inquiries?.data?.map((i) => (
              <article
                key={i.id}
                className="mt-4 rounded border border-subtle p-4"
              >
                <h3 className="font-bold">
                  {i.kind} · {i.buyer_name || <T en="Name not stated" bn="নাম উল্লেখ নেই" />}
                </h3>
                <p>{i.buyer_phone || <T en="Phone not stated" bn="ফোন উল্লেখ নেই" />}</p>
                <p className="whitespace-pre-wrap break-words">{i.message}</p>
                <PortalForm kind="inquiry" showroom={selected} record={i} />
              </article>
            ))}
          </section>
          <nav className="my-6 flex gap-5" aria-label="Workspace pagination">
            {page > 1 && (
              <Link href={`${base}&page=${page - 1}`}><T en="Previous page" bn="আগের পাতা" /></Link>
            )}
            {Math.max(inventory?.count || 0, inquiries?.count || 0) >
              page * 20 && (
              <Link href={`${base}&page=${page + 1}`}><T en="Next page" bn="পরের পাতা" /></Link>
            )}
          </nav>
          <section id="profile" className="mt-8">
            <h2 className="text-xl font-bold"><T en="Showroom profile" bn="শোরুম প্রোফাইল" /></h2>
            <p className="mt-2">
              <T
                en="Phone and exact address remain private. Listing status, area, slug, ratings and images are managed by KZ MOTORS."
                bn="ফোন ও সুনির্দিষ্ট ঠিকানা ব্যক্তিগত থাকে। তালিকার অবস্থা, এলাকা, স্লাগ, রেটিং ও ছবি KZ MOTORS পরিচালনা করে।"
              />
            </p>
            {profile?.error || !profile?.data ? (
              <p role="alert"><T en="Profile unavailable." bn="প্রোফাইল অনুপলব্ধ।" /></p>
            ) : access.owner ? (
              <PortalForm
                kind="profile"
                showroom={selected}
                key={profile.data.updated_at}
                record={profile.data}
              />
            ) : (
              <p className="mt-4">
                <T en="Only the showroom owner can edit the profile." bn="শুধু শোরুম মালিকই প্রোফাইল সম্পাদনা করতে পারবেন।" />
              </p>
            )}
          </section>
        </>
      )}
      <a className="mt-8 inline-block underline" href={WHATSAPP_LINK}>
        <T en="Contact KZ MOTORS on WhatsApp" bn="WhatsApp-এ KZ MOTORS-এর সাথে যোগাযোগ" />
      </a>
    </main>
  );
}
