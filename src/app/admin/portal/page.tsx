import { requireAdmin } from "@/lib/server/authorization";
import { PortalForm } from "@/components/portal/PortalForm";
import { formatTimestampDhaka } from "@/lib/format";
import Link from "next/link";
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
      <h1 className="text-3xl font-bold">Showroom portal access</h1>
      <p className="mt-3">
        Administrator and Super Administrator invitation management. Global
        Users permissions are unchanged.
      </p>
      <p className="mt-3 text-secondary">
        Use an existing account UUID and showroom UUID. New auth accounts must
        be provisioned by the owner in Supabase Auth; no account is created or
        email sent here. Share the portal URL with the intended account through
        an approved private channel. No public claiming or self-registration.
      </p>
      <PortalForm kind="invite" admin />
      <h2 className="mt-8 text-xl font-bold">Invitations</h2>
      {invites.error ? (
        <p role="alert">
          Invitations unavailable. Review migration 0006 and permissions.
        </p>
      ) : !invites.data?.length ? (
        <p>No invitations.</p>
      ) : (
        invites.data.map((i) => (
          <article
            key={i.id}
            className="mt-4 break-words rounded border border-subtle p-4"
          >
            <p>
              Showroom: {i.showroom_id}
              <br />
              Account: {i.profile_id}
              <br />
              {i.member_role} · {i.state} · expiry{" "}
              {formatTimestampDhaka(i.expires_at)} BST
            </p>
            {i.state === "pending" && (
              <PortalForm kind="revoke-invite" admin record={i} />
            )}
          </article>
        ))
      )}
      <h2 className="mt-8 text-xl font-bold">Memberships</h2>
      {members.error ? (
        <p role="alert">Memberships unavailable.</p>
      ) : !members.data?.length ? (
        <p>No portal accounts or memberships.</p>
      ) : (
        members.data.map((m) => (
          <article
            key={m.id}
            className="mt-4 break-words rounded border border-subtle p-4"
          >
            <p>
              Showroom: {m.showroom_id}
              <br />
              Account: {m.profile_id}
              <br />
              {m.member_role} · {m.active ? "active" : "revoked"}
            </p>
            {m.active && <PortalForm kind="revoke-member" admin record={m} />}
          </article>
        ))
      )}
      <nav className="mt-6 flex gap-4">
        {page > 1 && <Link href={`?page=${page - 1}`}>Previous</Link>}
        {Math.max(invites.count || 0, members.count || 0) > page * 20 && (
          <Link href={`?page=${page + 1}`}>Next</Link>
        )}
      </nav>
    </>
  );
}
