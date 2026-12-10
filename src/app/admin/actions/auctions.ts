"use server";
import { requireAdmin } from "@/lib/server/authorization";
import { uuid } from "@/lib/server/validation";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "./content";

/** 'YYYY-MM-DDTHH:mm' (Dhaka wall time, the operator's timezone) -> instant. */
function dhakaInstant(value: unknown): string {
  const s = String(value ?? "");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) throw new Error("date");
  const d = new Date(`${s}:00+06:00`); // Asia/Dhaka is UTC+6, no DST
  if (Number.isNaN(d.getTime())) throw new Error("date");
  return d.toISOString();
}

/** Whole BDT >= 1, or null for an empty optional field. */
function bdt(value: unknown, optional = false): number | null {
  const s = String(value ?? "").trim();
  if (s === "" && optional) return null;
  if (!/^\d{1,9}$/.test(s)) throw new Error("amount");
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < 1 || n > 1000000000) throw new Error("amount");
  return n;
}

function revalidateAuctions() {
  revalidatePath("/admin/auctions");
  revalidatePath("/auctions");
}

export async function createAuction(form: FormData): Promise<ActionResult> {
  try {
    const { db } = await requireAdmin();
    const vehicle = uuid(form.get("vehicle"));
    const starting = bdt(form.get("starting"));
    const reserve = bdt(form.get("reserve"), true);
    const minIncrement = bdt(form.get("min_increment"), true) ?? 5000;
    const startsAt = dhakaInstant(form.get("starts_at"));
    const endsAt = dhakaInstant(form.get("ends_at"));
    const { error } = await db.rpc("admin_create_auction", {
      p_vehicle: vehicle,
      p_starting: starting,
      p_reserve: reserve,
      p_min_increment: minIncrement,
      p_starts_at: startsAt,
      p_ends_at: endsAt,
    });
    if (error) throw new Error();
    revalidateAuctions();
    return {
      ok: true,
      message:
        "Auction scheduled and audited. It goes live automatically at its start time.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Auction not created. Check the vehicle (published only), prices (min ৳1, whole BDT), and schedule in Dhaka time — end must be after start and in the future. Requires migration 0007.",
    };
  }
}

export async function rescheduleAuction(form: FormData): Promise<ActionResult> {
  try {
    const { db } = await requireAdmin();
    const id = uuid(form.get("id"));
    const startsAt = dhakaInstant(form.get("starts_at"));
    const endsAt = dhakaInstant(form.get("ends_at"));
    const { error } = await db.rpc("admin_reschedule_auction", {
      p_id: id,
      p_starts_at: startsAt,
      p_ends_at: endsAt,
    });
    if (error) throw new Error();
    revalidateAuctions();
    return { ok: true, message: "Schedule updated and audited." };
  } catch {
    return {
      ok: false,
      message:
        "Schedule not changed. Only unsold, not-yet-live auctions can be rescheduled; end must be after start and in the future (Dhaka time).",
    };
  }
}

export async function cancelAuction(form: FormData): Promise<ActionResult> {
  try {
    const { db } = await requireAdmin();
    const id = uuid(form.get("id"));
    const { error } = await db.rpc("admin_cancel_auction", { p_id: id });
    if (error) throw new Error();
    revalidateAuctions();
    return {
      ok: true,
      message: "Auction cancelled and audited. No record was deleted.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Cancel failed. Only scheduled or live auctions can be cancelled; finished auctions stay as they are.",
    };
  }
}

export async function runAuctionCloser(): Promise<ActionResult> {
  try {
    const { db } = await requireAdmin();
    const { data, error } = await db.rpc("process_auctions");
    if (error) throw new Error();
    const r = typeof data === "string" ? JSON.parse(data) : data;
    const started = Number(r?.started ?? 0),
      closed = Number(r?.closed ?? 0),
      soon = Number(r?.ending_soon ?? 0),
      resumed = Number(r?.resumed_live ?? 0);
    revalidateAuctions();
    if (started + closed + soon + resumed === 0)
      return { ok: true, message: "Closer ran — nothing was due. No auction changed." };
    return {
      ok: true,
      message: `Closer ran: ${started} started, ${closed} closed, ${soon} marked ending soon, ${resumed} resumed. Each change is audited.`,
    };
  } catch {
    return {
      ok: false,
      message:
        "Closer unavailable. Check migration 0007 and permissions; no auction state was changed.",
    };
  }
}
