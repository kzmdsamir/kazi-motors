"use server";
import { requireAdmin } from "@/lib/server/authorization";
import { revalidatePath } from "next/cache";
import { runSheetSync } from "@/lib/server/sheet-sync";
import type { ActionResult } from "./content";

/**
 * Admin-triggered server sheet sync (Phase 5). No cron, no schedule —
 * this action is the only trigger; scheduling is an owner decision.
 */
export async function runSheetSyncAction(): Promise<ActionResult> {
  try {
    const { user } = await requireAdmin();
    const initiatedBy =
      user?.email?.split("@")[0] ?? user?.id ?? "admin";
    const outcome = await runSheetSync(initiatedBy);
    revalidatePath("/admin/sync");
    revalidatePath("/");
    revalidatePath("/showrooms");
    revalidatePath("/cars");
    return { ok: outcome.ok, message: outcome.message };
  } catch {
    return {
      ok: false,
      message: "Sheet sync unavailable — administrator session required. Nothing was changed.",
    };
  }
}
