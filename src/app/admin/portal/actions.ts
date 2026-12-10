"use server";
import { requireAdmin } from "@/lib/server/authorization";
import { uuid } from "@/lib/server/validation";
import { revalidatePath } from "next/cache";
export async function managePortalAccess(kind: string, form: FormData) {
  try {
    const { db } = await requireAdmin();
    let error;
    if (kind === "invite") {
      const role = String(form.get("role"));
      if (!["owner", "staff"].includes(role)) throw new Error();
      ({ error } = await db.rpc("admin_invite_showroom", {
        p_showroom: uuid(form.get("showroom")),
        p_profile: uuid(form.get("profile")),
        p_role: role,
      }));
    } else if (["revoke-invite", "revoke-member"].includes(kind))
      ({ error } = await db.rpc("admin_revoke_showroom_access", {
        p_id: uuid(form.get("id")),
        p_invitation: kind === "revoke-invite",
      }));
    else throw new Error();
    if (error) throw new Error();
    revalidatePath("/admin/portal");
    revalidatePath("/dashboard/showroom");
    return {
      ok: true,
      message:
        kind === "invite"
          ? "Invitation saved. The named account can accept it in the portal; no email has been sent."
          : "Access revoked and audited.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Not saved. Check account/showroom IDs, duplicate pending invitations, migration 0006 and permissions.",
    };
  }
}
