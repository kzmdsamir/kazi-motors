import { requireAdmin } from "@/lib/server/authorization";
import { PortalForm } from "@/components/portal/PortalForm";
import { formatTimestampDhaka } from "@/lib/format";
import Link from "next/link";
import { T } from "@/components/T";
export default async function PortalAccess({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { db } = await requireAdmin();
  const params = await searchParams;
  const page = Math.min(10000, Math.max(1, parseInt(params.page || "1") || 1));
  const [invites, members] = await Promise.all([
    db
      .from("showroom_invitations")
      .select("id,showroom_id,profile_id,member_role,state,expires_at", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range((page - 1) * 20, page * 20 - 1),
    db
      .from("showroom_members")
      .select("id,showroom_id,profile_id,member_role,active", {
        count: "exact",
      })
      .order("created_at", { ascending: false })
      .range((page - 1) * 20, page * 20 - 1),
  ]);
  return (
    <>
      <h1 className="text-3xl font-bold"><T en="Showroom portal access" bn="শোরুম পোর্টাল প্রবেশ" /></h1>
      <p className="mt-3">
        <T
          en="Administrator and Super Administrator invitation management. Global Users permissions are unchanged."
          bn="প্রশাসক ও সুপার-প্রশাসক আমন্ত্রণ ব্যবস্থাপনা। গ্লোবাল ইউজার অনুমতি অপরিবর্তিত।"
        />
      </p>
      <p className="mt-3 text-secondary">
        <T
          en="Use an existing account UUID and showroom UUID. New auth accounts must be provisioned by the owner in Supabase Auth; no account is created or email sent here. Share the portal URL with the intended account through an approved private channel. No public claiming or self-registration."
          bn="বিদ্যমান অ্যাকাউন্ট UUID ও শোরুম UUID ব্যবহার করুন। নতুন অ্যাকাউন্ট মালিককে Supabase Auth-এ তৈরি করতে হবে; এখানে কোনো অ্যাকাউন্ট তৈরি বা ইমেইল পাঠানো হয় না। অনুমোদিত ব্যক্তিগত চ্যানেলে ইচ্ছুক অ্যাকাউন্টের সাথে পোর্টাল URL শেয়ার করুন। কোনো পাবলিক দাবি বা সেলফ-রেজিস্ট্রেশন নেই।"
        />
      </p>
      <PortalForm kind="invite" admin />
      <h2 className="mt-8 text-xl font-bold"><T en="Invitations" bn="আমন্ত্রণ" /></h2>
      {invites.error ? (
        <p role="alert">
          <T en="Invitations unavailable. Review migration 0006 and permissions." bn="আমন্ত্রণ অনুপলব্ধ। মাইগ্রেশন 0006 ও অনুমতি পর্যালোচনা করুন।" />
        </p>
      ) : !invites.data?.length ? (
        <p><T en="No invitations." bn="কোনো আমন্ত্রণ নেই।" /></p>
      ) : (
        invites.data.map((i) => (
          <article
            key={i.id}
            className="mt-4 break-words rounded border border-subtle p-4"
          >
            <p>
              <T en="Showroom:" bn="শোরুম:" /> {i.showroom_id}
              <br />
              <T en="Account:" bn="অ্যাকাউন্ট:" /> {i.profile_id}
              <br />
              {i.member_role} · {i.state} · <T en="expiry" bn="মেয়াদ" />{" "}
              {formatTimestampDhaka(i.expires_at)} BST
            </p>
            {i.state === "pending" && (
              <PortalForm kind="revoke-invite" admin record={i} />
            )}
          </article>
        ))
      )}
      <h2 className="mt-8 text-xl font-bold"><T en="Memberships" bn="সদস্যপদ" /></h2>
      {members.error ? (
        <p role="alert"><T en="Memberships unavailable." bn="সদস্যপদ অনুপলব্ধ।" /></p>
      ) : !members.data?.length ? (
        <p><T en="No portal accounts or memberships." bn="কোনো পোর্টাল অ্যাকাউন্ট বা সদস্যপদ নেই।" /></p>
      ) : (
        members.data.map((m) => (
          <article
            key={m.id}
            className="mt-4 break-words rounded border border-subtle p-4"
          >
            <p>
              <T en="Showroom:" bn="শোরুম:" /> {m.showroom_id}
              <br />
              <T en="Account:" bn="অ্যাকাউন্ট:" /> {m.profile_id}
              <br />
              {m.member_role} · {m.active ? <T en="active" bn="সক্রিয়" /> : <T en="revoked" bn="প্রত্যাহৃত" />}
            </p>
            {m.active && <PortalForm kind="revoke-member" admin record={m} />}
          </article>
        ))
      )}
      <nav className="mt-6 flex gap-4">
        {page > 1 && <Link href={`?page=${page - 1}`}><T en="Previous" bn="আগের" /></Link>}
        {Math.max(invites.count || 0, members.count || 0) > page * 20 && (
          <Link href={`?page=${page + 1}`}><T en="Next" bn="পরের" /></Link>
        )}
      </nav>
    </>
  );
}
