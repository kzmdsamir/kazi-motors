"use server";
import { revalidatePath } from "next/cache";
import { requirePortalIdentity, requireShowroom } from "@/lib/server/portal";
import { parseContent } from "@/lib/server/admin-validation";
import { publicText, uuid } from "@/lib/server/validation";
export async function portalAction(
  kind: string,
  form: FormData,
): Promise<{ ok: boolean; message: string }> {
  try {
    if (kind === "accept") {
      const { db } = await requirePortalIdentity();
      const { error } = await db.rpc("accept_showroom_invitation", {
        p_id: uuid(form.get("id")),
      });
      if (error) throw new Error();
    } else {
      const { db, showroom } = await requireShowroom(
        form.get("showroom"),
        kind === "profile",
      );
      let error;
      if (kind === "vehicle") {
        const data = parseContent("vehicles", form);
        delete data.showroom_id;
        if (
          data.location &&
          ![
            "Uttara",
            "Dhaka",
            "Bangladesh",
            "Uttara, Dhaka",
            "Uttara, Dhaka, Bangladesh",
            "Not stated",
          ].includes(String(data.location))
        )
          throw new Error();
        if (
          !["draft", "published", "sold", "archived"].includes(
            String(data.status),
          )
        )
          throw new Error();
        ({ error } = await db.rpc("portal_save_vehicle", {
          p_showroom: showroom,
          p_id: form.get("_id") || null,
          p_version: form.get("_version") || null,
          p_data: data,
        }));
      } else if (kind === "profile") {
        const privateValue = (k: string, max: number) => {
          const v = String(form.get(k) || "").trim();
          if (v.length > max || /[<>\x00-\x1f]/.test(v)) throw new Error();
          return v || null;
        };
        const data = {
          name: publicText(form.get("name"), 180),
          hours: form.get("hours") ? publicText(form.get("hours"), 180) : null,
          address: privateValue("address", 500),
          phone: privateValue("phone", 40),
        };
        ({ error } = await db.rpc("portal_save_profile", {
          p_showroom: showroom,
          p_version: form.get("_version"),
          p_data: data,
        }));
      } else if (kind === "inquiry") {
        const status = String(form.get("status"));
        if (!["new", "contacted", "viewing", "closed"].includes(status))
          throw new Error();
        // Resolve the requested record through RLS and bind it to the selected tenant.
        const { data } = await db
          .from("inquiries")
          .select("id")
          .eq("id", uuid(form.get("id")))
          .eq("portal_showroom_id", showroom)
          .maybeSingle();
        if (!data) throw new Error();
        ({ error } = await db.rpc("portal_inquiry_status", {
          p_id: data.id,
          p_status: status,
          p_version: form.get("_version"),
        }));
      } else throw new Error();
      if (error) throw new Error();
    }
    revalidatePath("/", "layout");
    return { ok: true, message: "Saved and audited." };
  } catch {
    return {
      ok: false,
      message:
        "Not saved. Check permissions, privacy configuration, required fields or conflicting edits; reload before retrying.",
    };
  }
}
