import "server-only";
import { createClient } from "@/lib/supabase/server";
import { uuid } from "./validation";
export async function requirePortalIdentity() {
  const db = await createClient();
  if (!db) throw new Error("Service unavailable");
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) throw new Error("Unauthorized");
  const { data: profile, error: pe } = await db
    .from("profiles")
    .select("suspended")
    .eq("id", user.id)
    .single();
  if (pe || !profile || profile.suspended) throw new Error("Forbidden");
  return { db, user };
}
export async function requireShowroom(id: unknown, owner = false) {
  const showroom = uuid(id);
  const { db, user } = await requirePortalIdentity();
  const { data, error } = await db
    .from("showroom_members")
    .select("member_role")
    .eq("showroom_id", showroom)
    .eq("profile_id", user.id)
    .eq("active", true)
    .maybeSingle();
  if (error || !data || (owner && data.member_role !== "owner"))
    throw new Error("Showroom access unavailable");
  return { db, user, showroom, owner: data.member_role === "owner" };
}
