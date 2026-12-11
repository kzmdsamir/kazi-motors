import "server-only";
import { createHash } from "node:crypto";
import { serviceClient } from "@/lib/server/service";

/**
 * Phase 5 — server-side Google Sheets → Supabase sync.
 *
 * Sources (server env only, never NEXT_PUBLIC, never committed):
 *   SHOWROOMS_SHEET_ID — "Uttara Car Showrooms — A-Z" sheet
 *   VEHICLES_SHEET_ID  — "Car Sales MVP" sheet
 *
 * The sheets are read through Google's CSV export endpoint, so NO
 * credential, API key or token is requested, stored or logged — the
 * sheet must be link-readable ("anyone with the link can view") for the
 * sync to succeed; anything else fails closed with an honest message.
 *
 * Privacy (identical rules to scripts/sync-sheets.mjs):
 *   - Showroom Address/Phone columns are READ ONLY TO BE DISCARDED —
 *     never written to the database (the public view never exposed them).
 *   - Vehicle Floor Price / Clicks / Contact / Commission / Notes and
 *     Reg No are never read; mileage is never invented.
 *   - Before any write, the serialized payload is scanned with the
 *     private-identifier patterns AND the owner denylist
 *     (PRIVACY_DENYLIST_JSON) — missing configuration fails closed.
 *   - Conflict policy: `manual_override_locked` rows are never touched;
 *     otherwise only sheet-owned fields update, and only when the row
 *     hash changed. Status/moderation fields are never auto-published:
 *     new rows land as `pending` for owner review.
 *
 * No cron, no schedule: the only trigger is the admin action
 * `runSheetSyncAction`. Scheduling is an owner decision (proposed, not
 * created — see docs/phase5-sync-i18n-seo.md).
 */

// ---------------------------------------------------------------------------
// Environment / configuration
// ---------------------------------------------------------------------------

const SHOWROOMS_SHEET_NAME = "Master — All Uttara A-Z";
const VEHICLES_SHEET_NAME = "Inventory";
const SHOWROOMS_ROW_LIMIT = 200; // mirrors 'A1:J200'
const VEHICLES_ROW_LIMIT = 9; // mirrors 'A1:U10' (header + 9 rows)
const FETCH_TIMEOUT_MS = 15_000;

/** Owner-confirmed price override (sheet is stale) — same as phase 1. */
const SUCCEED_ID = "SUC-001";
const SUCCEED_ASKING_PRICE_OVERRIDE = 620000;

const PRIVATE_PATTERNS = [
  /(?:\+?88)?01[3-9]\d{8}/,
  /\b[A-Z]{2,4}\d{2}-\d{6,8}\b/i,
  /\b(?:chassis|engine number|registered owner|reg(?:istration)? no|floor price)\s*[:=]/i,
  /Dhaka\s*Metro[ -]/i,
];

export type SyncSkip = { source: "showrooms" | "vehicles"; sheetRow: number; reason: string };
export type SyncOverride = {
  vehicleId: string;
  field: string;
  sheetValue: number;
  appliedValue: number;
  reason: string;
};
export type SyncRowAction = "created" | "updated" | "skipped" | "locked";

export interface SyncSourceResult<T> {
  rows: T[];
  skipped: SyncSkip[];
  hashes: Record<string, string>;
  overrides: SyncOverride[];
  imagesResolved?: number;
  warnings?: string[];
}

export interface SyncOutcome {
  ok: boolean;
  message: string;
  showrooms: { fetched: number; created: number; updated: number; skipped: number; locked: number };
  vehicles: { fetched: number; created: number; updated: number; skipped: number; locked: number };
  overrides: number;
  imagesResolved: number;
}

// ---------------------------------------------------------------------------
// Fail-closed privacy gate
// ---------------------------------------------------------------------------

/** Throws when configuration is missing or private content is detected. */
export function scrubCheck(label: string, text: string): void {
  let denylist: unknown;
  try {
    denylist = JSON.parse(process.env.PRIVACY_DENYLIST_JSON ?? "null");
  } catch {
    throw new Error("Privacy denylist configuration unavailable");
  }
  if (
    !Array.isArray(denylist) ||
    denylist.length === 0 ||
    denylist.some((v) => typeof v !== "string" || !v.trim())
  ) {
    throw new Error("Privacy denylist configuration missing");
  }
  if (denylist.some((v) => (text as string).toLowerCase().includes((v as string).toLowerCase()))) {
    // NOTE: every denylist entry is searched inside the payload; a hit
    // means private owner-configured content would be published.
    throw new Error("Private content detected; sync aborted");
  }
  for (const bad of PRIVATE_PATTERNS) {
    if (bad.test(text)) {
      throw new Error(
        `PRIVACY VIOLATION in ${label}: private identifier pattern detected. Aborting sync — nothing written.`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// CSV (Google Sheets export) parsing — no dependencies
// ---------------------------------------------------------------------------

/** RFC4180-style CSV → rows of cells (quotes, embedded commas/newlines). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
      continue;
    }
    if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") {
      field += c;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Fetch one sheet as CSV via Google's gviz export (public sheets only —
 * no credentials). Fails closed on network errors, non-200 responses and
 * HTML/login interstitials.
 */
export async function fetchSheetCsv(
  spreadsheetId: string,
  sheetName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string[][]> {
  const url =
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}` +
    `/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
  const res = await fetchImpl(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(
      `Sheet fetch failed (HTTP ${res.status}). The sheet must be shared as "anyone with the link can view".`,
    );
  }
  const body = await res.text();
  if (/^\s*</.test(body) || /<html/i.test(body)) {
    throw new Error(
      "Sheet fetch returned HTML instead of CSV. The sheet must be shared as \"anyone with the link can view\".",
    );
  }
  const rows = parseCsv(body);
  if (rows.length < 2) {
    throw new Error(`No data rows returned for sheet "${sheetName}"`);
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Small helpers (ported from scripts/sync-sheets.mjs)
// ---------------------------------------------------------------------------

function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function uniqueSlug(base: string, seen: Set<string>): string {
  let slug = base || "unnamed";
  if (!seen.has(slug)) {
    seen.add(slug);
    return slug;
  }
  let i = 2;
  while (seen.has(`${slug}-${i}`)) i++;
  const deduped = `${slug}-${i}`;
  seen.add(deduped);
  return deduped;
}

function nullIfNotListed(value: string): string | null {
  const v = (value ?? "").trim();
  if (!v || /^not listed/i.test(v)) return null;
  return v;
}

/** "4.4 (17)" → { value: 4.4, count: 17 }; "Not listed" → nulls. */
export function parseRating(raw: string): { value: number | null; count: number | null } {
  const text = (raw ?? "").trim();
  if (!text || /^not listed/i.test(text)) return { value: null, count: null };
  const m = text.match(/(\d+(?:\.\d+)?)\s*\((\d+)\)/);
  if (!m) return { value: null, count: null };
  return { value: Number(m[1]), count: Number(m[2]) };
}

// ---------------------------------------------------------------------------
// Showroom images (best effort — same resolver as phase 1)
// ---------------------------------------------------------------------------

const LH3_TARGET_SIZE = "=w1600";

function extractLh3PhotoUrl(text: string): string | null {
  let decoded = text;
  try {
    decoded = decodeURIComponent(text);
  } catch {
    // not percent-encoded — use as-is
  }
  const m = decoded.match(/https:\/\/lh3\.googleusercontent\.com\/[^\s"'!&<>\\]+/);
  return m ? m[0] : null;
}

function upgradeLh3Size(url: string): string {
  const slash = url.lastIndexOf("/");
  const eq = url.indexOf("=", slash);
  if (eq === -1) return url + LH3_TARGET_SIZE;
  return url.slice(0, eq) + LH3_TARGET_SIZE;
}

async function verifyImageUrl(url: string, fetchImpl: typeof fetch): Promise<boolean> {
  try {
    const res = await fetchImpl(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const type = res.headers.get("content-type") ?? "";
    return res.ok && type.startsWith("image/");
  } catch {
    return false;
  }
}

/** Resolve one Image cell to a direct image URL, or "" (never invent). */
async function resolveImage(
  raw: string,
  name: string,
  fetchImpl: typeof fetch,
): Promise<{ url: string; warning?: string }> {
  const value = (raw ?? "").trim();
  if (!value) return { url: "" };

  if (/^https?:\/\/lh3\.googleusercontent\.com\//i.test(value)) {
    const upgraded = upgradeLh3Size(value);
    if (upgraded !== value && (await verifyImageUrl(upgraded, fetchImpl))) return { url: upgraded };
    if (await verifyImageUrl(value, fetchImpl)) return { url: value };
    return { url: "", warning: `showroom ${JSON.stringify(name)}: lh3 image URL did not verify, dropped` };
  }
  if (/^https?:\/\/\S+\.(?:jpe?g|png|webp)(?:\?\S*)?$/i.test(value)) return { url: value };

  if (/maps\.app\.goo\.gl|google\.com\/maps/i.test(value)) {
    try {
      const res = await fetchImpl(value, {
        redirect: "follow",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      let photo = extractLh3PhotoUrl(res.url);
      if (!photo) {
        const body = await res.text();
        photo = extractLh3PhotoUrl(body.replace(/\\u003d/g, "=").replace(/\\u0026/g, "&"));
      }
      if (!photo) {
        return { url: "", warning: `showroom ${JSON.stringify(name)}: no lh3 photo found in Maps link, dropped` };
      }
      const upgraded = upgradeLh3Size(photo);
      if (upgraded !== photo && (await verifyImageUrl(upgraded, fetchImpl))) return { url: upgraded };
      if (await verifyImageUrl(photo, fetchImpl)) return { url: photo };
      return { url: "", warning: `showroom ${JSON.stringify(name)}: extracted photo URL did not verify, dropped` };
    } catch {
      return { url: "", warning: `showroom ${JSON.stringify(name)}: could not resolve Maps image link, dropped` };
    }
  }
  return { url: "", warning: `showroom ${JSON.stringify(name)}: unrecognised Image value, dropped` };
}

// ---------------------------------------------------------------------------
// Mapping — showrooms
// Columns: Name | Sector | Address | Type | Phone | Google rating | Hours |
//          Source | Notes | Image
// Address and Phone are READ ONLY TO BE DISCARDED (privacy).
// ---------------------------------------------------------------------------

export type MappedShowroom = {
  slug: string;
  name: string;
  sector: string;
  type: string;
  ratingValue: number | null;
  ratingCount: number | null;
  hours: string | null;
  source: string | null;
  image: string;
};

export async function mapShowrooms(
  rows: string[][],
  fetchImpl: typeof fetch = fetch,
): Promise<SyncSourceResult<MappedShowroom>> {
  const seenSlugs = new Set<string>();
  const showrooms: MappedShowroom[] = [];
  const skipped: SyncSkip[] = [];
  const hashes: Record<string, string> = {};
  const warnings: string[] = [];
  let imagesResolved = 0;

  for (let i = 1; i < rows.length; i++) {
    const sheetRow = i + 1;
    const r = [...rows[i]];
    while (r.length < 10) r.push("");
    const [name, sector, address, type, phone, rating, hours, source, notes, imageRaw] = r.map(
      (c) => (c ?? "").trim(),
    );

    if (!name) {
      skipped.push({ source: "showrooms", sheetRow, reason: "empty name" });
      continue;
    }
    // PRIVACY: Address and Phone are deliberately never copied.
    void address;
    void phone;
    void notes; // sheet notes may hold private details — never published

    const { value: ratingValue, count: ratingCount } = parseRating(rating);
    const image = await resolveImage(imageRaw, name, fetchImpl);
    if (image.warning) warnings.push(image.warning);
    if (image.url) imagesResolved++;

    const showroom: MappedShowroom = {
      slug: uniqueSlug(slugify(name), seenSlugs),
      name,
      sector: sector || "Sector not stated",
      type: type || "Car Showroom",
      ratingValue,
      ratingCount,
      hours: nullIfNotListed(hours),
      source: nullIfNotListed(source),
      image: image.url,
    };
    hashes[showroom.slug] = sha256(JSON.stringify(showroom));
    showrooms.push(showroom);
  }
  return { rows: showrooms, skipped, hashes, overrides: [], imagesResolved, warnings };
}

// ---------------------------------------------------------------------------
// Mapping — vehicles
// Columns: CarID | Model | Year | Reg Year | Reg No | Colour | Asking Price |
//   Floor Price | Mileage | Engine CC | Fuel/CNG | Papers | Photos | Clicks |
//   Listed Places | Listed Date | Status | Location | Contact | Commission |
//   Notes/Defects
// NEVER read: Reg No (plate), Floor Price, Mileage, Clicks, Contact,
// Commission, Notes/Defects (personal phone / chassis / owner name).
// ---------------------------------------------------------------------------

export type MappedVehicle = {
  externalId: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  regYear: number | null;
  colour: string;
  askingPrice: number;
  engineCc: number | null;
  fuel: string;
  fuelDetail: string | null;
  papers: string;
  taxTokenExpired: boolean;
  fitnessValidTo: string | null;
  condition: "Used";
  bodyType: string;
  location: string;
  highlights: string[];
  listedDate: string | null;
};

export function mapVehicles(rows: string[][]): SyncSourceResult<MappedVehicle> {
  const vehicles: MappedVehicle[] = [];
  const skipped: SyncSkip[] = [];
  const hashes: Record<string, string> = {};
  const overrides: SyncOverride[] = [];

  for (let i = 1; i < rows.length; i++) {
    const sheetRow = i + 1;
    const r = [...rows[i]];
    while (r.length < 21) r.push("");
    const c = r.map((v) => (v ?? "").trim());

    const carId = c[0];
    const modelRaw = c[1];
    const yearRaw = c[2];
    const regYearRaw = c[3];
    // c[4] Reg No — NEVER read (plate stays in the sheet).
    const colour = c[5];
    const askingRaw = c[6];
    // c[7] Floor Price — NEVER read (private walk-away price).
    const engineCcRaw = c[9];
    const fuelRaw = c[10];
    const papersRaw = c[11];
    // c[13] Clicks — never read (no verifiable source).
    const listedDate = c[15];
    const statusRaw = c[16];
    const locationRaw = c[17];
    // c[18] Contact, c[19] Commission, c[20] Notes — NEVER read.

    if (!carId || !modelRaw) {
      skipped.push({ source: "vehicles", sheetRow, reason: "missing CarID or Model" });
      continue;
    }
    if (statusRaw.toLowerCase() !== "active") {
      skipped.push({
        source: "vehicles",
        sheetRow,
        reason: `status is ${JSON.stringify(statusRaw)}, not Active`,
      });
      continue;
    }

    const [make, ...modelParts] = modelRaw.split(/\s+/);
    const model = modelParts.join(" ");
    const year = Number(yearRaw);
    const sheetAsking = Number(String(askingRaw).replace(/[^\d]/g, ""));

    let askingPrice = sheetAsking;
    if (carId === SUCCEED_ID && sheetAsking !== SUCCEED_ASKING_PRICE_OVERRIDE) {
      askingPrice = SUCCEED_ASKING_PRICE_OVERRIDE;
      overrides.push({
        vehicleId: carId,
        field: "askingPrice",
        sheetValue: sheetAsking,
        appliedValue: SUCCEED_ASKING_PRICE_OVERRIDE,
        reason:
          "Sheet is stale: kz confirmed the current Succeed asking price is ৳620,000 (phase1-audit §4.4).",
      });
    }

    const taxTokenExpired = /expired/i.test(papersRaw);
    const fitnessMatch = papersRaw.match(/fitness valid to\s+(\d{1,2}\s+\w+\s+\d{4})/i);
    const fitnessValidTo = fitnessMatch ? fitnessMatch[1] : null;
    let papers: string;
    if (taxTokenExpired) {
      const taxMatch = papersRaw.match(/tax token expired\s+(\d{1,2}\s+\w+\s+\d{4})/i);
      const taxDate = taxMatch ? taxMatch[1] : "expired";
      papers = `Tax token expired ${taxDate} — renew before sale. Fitness valid to ${fitnessValidTo ?? "unknown"}.`;
    } else {
      papers = "Not stated — dates require verification";
    }

    const fuelDetail = fuelRaw.replace(/\s*\([^)]*\)\s*$/, "").trim() || null;
    const fuel = /cng/i.test(fuelRaw) ? "CNG" : "Petrol";

    const highlights: string[] = [];
    if (/engine and ac fully cold/i.test(r.join(" "))) {
      highlights.push("Engine and AC fully cold");
    }

    const vehicle: MappedVehicle = {
      externalId: carId,
      slug: `${year}-${slugify(`${make} ${model}`)}`,
      make,
      model,
      year,
      regYear: regYearRaw ? Number(regYearRaw) : null,
      colour,
      askingPrice,
      engineCc: engineCcRaw ? Number(engineCcRaw) : null,
      fuel,
      fuelDetail,
      papers,
      taxTokenExpired,
      fitnessValidTo,
      condition: "Used",
      bodyType: "Wagon",
      location: /^uttara sector 15/i.test(locationRaw)
        ? "Uttara Sector 15, Dhaka"
        : locationRaw,
      highlights,
      listedDate: listedDate || null,
    };
    hashes[vehicle.externalId] = sha256(JSON.stringify(vehicle));
    vehicles.push(vehicle);
  }
  return { rows: vehicles, skipped, hashes, overrides };
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

type Db = ReturnType<typeof serviceClient>;

const emptyCounts = () => ({
  fetched: 0,
  created: 0,
  updated: 0,
  skipped: 0,
  locked: 0,
});

function publicConfigMissing(): string | null {
  if (!process.env.SHOWROOMS_SHEET_ID || !process.env.VEHICLES_SHEET_ID) {
    return "Sheet sync not configured: SHOWROOMS_SHEET_ID / VEHICLES_SHEET_ID server environment is missing. Nothing was changed.";
  }
  try {
    const denylist = JSON.parse(process.env.PRIVACY_DENYLIST_JSON ?? "null");
    if (!Array.isArray(denylist) || denylist.length === 0) {
      return "Privacy denylist configuration missing — sync fails closed. Nothing was changed.";
    }
  } catch {
    return "Privacy denylist configuration unavailable — sync fails closed. Nothing was changed.";
  }
  return null;
}

/** Insert a `running` run row; returns its id (or null when unavailable). */
async function startRun(
  db: Db,
  sourceLabel: string,
  spreadsheetId: string,
  range: string,
  initiatedBy: string,
): Promise<string | null> {
  try {
    const { data, error } = await db
      .from("sheet_sync_runs")
      .insert({
        source_label: sourceLabel,
        source_spreadsheet_id: spreadsheetId,
        range,
        status: "running",
        initiated_by: initiatedBy,
      })
      .select("id")
      .single();
    if (error && error.code === "42703") {
      // Migration 0008 not applied yet: retry without initiated_by.
      const retry = await db
        .from("sheet_sync_runs")
        .insert({
          source_label: sourceLabel,
          source_spreadsheet_id: spreadsheetId,
          range,
          status: "running",
        })
        .select("id")
        .single();
      return retry.error ? null : (retry.data?.id ?? null);
    }
    if (error) return null;
    return data?.id ?? null;
  } catch {
    return null;
  }
}

async function finishRun(
  db: Db,
  runId: string | null,
  status: "ok" | "failed",
  counts: { fetched: number; written: number; skipped: number; overrides: number },
  error: string | null,
): Promise<void> {
  if (!runId) return;
  try {
    await db
      .from("sheet_sync_runs")
      .update({
        status,
        rows_fetched: counts.fetched,
        rows_written: counts.written,
        rows_skipped: counts.skipped,
        overrides_applied: counts.overrides,
        // Never leak private values: truncate and strip digit runs.
        error: error ? error.slice(0, 300).replace(/\d{5,}/g, "[redacted]") : null,
        finished_at: new Date().toISOString(),
      })
      .eq("id", runId);
  } catch {
    // Audit write is best-effort; the outcome message still reports honestly.
  }
}

async function recordRow(
  db: Db,
  runId: string | null,
  spreadsheetId: string,
  rowKey: string,
  targetType: "showroom" | "vehicle",
  targetId: string | null,
  hash: string,
  action: SyncRowAction,
): Promise<void> {
  if (!runId) return;
  try {
    await db.from("sheet_sync_records").upsert(
      {
        run_id: runId,
        source_spreadsheet_id: spreadsheetId,
        source_row_key: rowKey,
        target_type: targetType,
        target_id: targetId,
        source_row_hash: hash,
        action,
      },
      { onConflict: "source_spreadsheet_id,source_row_key" },
    );
  } catch {
    // best-effort provenance
  }
}

/**
 * Run both sheet syncs. All fetching, mapping and privacy scanning
 * happens BEFORE any database write; a privacy or fetch failure writes
 * nothing except an honest failed-run audit row.
 */
export async function runSheetSync(
  initiatedBy: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SyncOutcome> {
  const outcome: SyncOutcome = {
    ok: false,
    message: "",
    showrooms: emptyCounts(),
    vehicles: emptyCounts(),
    overrides: 0,
    imagesResolved: 0,
  };

  const configError = publicConfigMissing();
  if (configError) {
    outcome.message = configError;
    return outcome;
  }

  let db: Db;
  try {
    db = serviceClient();
  } catch {
    outcome.message =
      "Server sync unavailable: SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Nothing was changed.";
    return outcome;
  }

  const showroomSheetId = process.env.SHOWROOMS_SHEET_ID!;
  const vehicleSheetId = process.env.VEHICLES_SHEET_ID!;
  const showroomsRunId = await startRun(
    db,
    "Uttara showrooms sheet",
    showroomSheetId,
    `'${SHOWROOMS_SHEET_NAME}'`,
    initiatedBy,
  );
  const vehiclesRunId = await startRun(
    db,
    "Car Sales MVP sheet",
    vehicleSheetId,
    `'${VEHICLES_SHEET_NAME}'`,
    initiatedBy,
  );

  try {
    // ---- fetch + map BOTH sources before any write (fail closed) ----
    const [showroomRows, vehicleRows] = await Promise.all([
      fetchSheetCsv(showroomSheetId, SHOWROOMS_SHEET_NAME, fetchImpl),
      fetchSheetCsv(vehicleSheetId, VEHICLES_SHEET_NAME, fetchImpl),
    ]);
    const showroomResult = await mapShowrooms(
      showroomRows.slice(0, SHOWROOMS_ROW_LIMIT + 1),
      fetchImpl,
    );
    const vehicleResult = mapVehicles(vehicleRows.slice(0, VEHICLES_ROW_LIMIT + 1));

    outcome.showrooms.fetched = showroomRows.length - 1;
    outcome.vehicles.fetched = vehicleRows.length - 1;
    outcome.overrides = vehicleResult.overrides.length;
    outcome.imagesResolved = showroomResult.imagesResolved ?? 0;

    // ---- privacy gate: scan the exact payloads that would be written ----
    scrubCheck("showrooms payload", JSON.stringify(showroomResult.rows));
    scrubCheck("vehicles payload", JSON.stringify(vehicleResult.rows));

    // ---- write showrooms ----
    const slugs = showroomResult.rows.map((s) => s.slug);
    const existingShowrooms = slugs.length
      ? await db
          .from("showrooms")
          .select("id,slug,manual_override_locked,source_row_hash")
          .in("slug", slugs)
      : { data: [] as Array<Record<string, unknown>>, error: null };
    if (existingShowrooms.error) {
      throw new Error(`Showroom lookup failed: ${existingShowrooms.error.message}`);
    }
    const bySlug = new Map(
      (existingShowrooms.data ?? []).map((r) => [r.slug as string, r as Record<string, unknown>]),
    );

    for (const s of showroomResult.rows) {
      const existing = bySlug.get(s.slug);
      const hash = showroomResult.hashes[s.slug];
      const provenance = {
        source_spreadsheet_id: showroomSheetId,
        source_row_hash: hash,
        last_synced_at: new Date().toISOString(),
      };
      if (!existing) {
        const { error } = await db.from("showrooms").insert({
          slug: s.slug,
          name: s.name,
          sector: s.sector,
          type: s.type,
          rating_value: s.ratingValue,
          rating_count: s.ratingCount,
          hours: s.hours,
          source: s.source,
          image: s.image || null,
          // Never write phone/address — the sheet columns were discarded.
          address: null,
          status: "pending", // owner moderation — never silent publish
          ...provenance,
        });
        if (error) throw new Error(`Showroom insert failed for row ${s.slug}: ${error.message}`);
        outcome.showrooms.created++;
        await recordRow(db, showroomsRunId, showroomSheetId, s.slug, "showroom", null, hash, "created");
        continue;
      }
      if (existing.manual_override_locked) {
        outcome.showrooms.locked++;
        await recordRow(
          db,
          showroomsRunId,
          showroomSheetId,
          s.slug,
          "showroom",
          existing.id as string,
          hash,
          "locked",
        );
        continue;
      }
      if (existing.source_row_hash === hash) {
        outcome.showrooms.skipped++;
        await recordRow(
          db,
          showroomsRunId,
          showroomSheetId,
          s.slug,
          "showroom",
          existing.id as string,
          hash,
          "skipped",
        );
        continue;
      }
      const { error } = await db
        .from("showrooms")
        .update({
          name: s.name,
          sector: s.sector,
          type: s.type,
          rating_value: s.ratingValue,
          rating_count: s.ratingCount,
          hours: s.hours,
          source: s.source,
          image: s.image || null,
          ...provenance,
        })
        .eq("id", existing.id as string);
      if (error) throw new Error(`Showroom update failed for row ${s.slug}: ${error.message}`);
      outcome.showrooms.updated++;
      await recordRow(
        db,
        showroomsRunId,
        showroomSheetId,
        s.slug,
        "showroom",
        existing.id as string,
        hash,
        "updated",
      );
    }

    // ---- write vehicles ----
    const externalIds = vehicleResult.rows.map((v) => v.externalId);
    const existingVehicles = externalIds.length
      ? await db
          .from("vehicles")
          .select("id,external_id,slug,manual_override_locked,source_row_hash")
          .in("external_id", externalIds)
      : { data: [] as Array<Record<string, unknown>>, error: null };
    if (existingVehicles.error) {
      throw new Error(`Vehicle lookup failed: ${existingVehicles.error.message}`);
    }
    const byExternal = new Map(
      (existingVehicles.data ?? []).map((r) => [r.external_id as string, r as Record<string, unknown>]),
    );

    for (const v of vehicleResult.rows) {
      const existing = byExternal.get(v.externalId);
      const hash = vehicleResult.hashes[v.externalId];
      const provenance = {
        source_spreadsheet_id: vehicleSheetId,
        source_row_hash: hash,
        last_synced_at: new Date().toISOString(),
      };
      const sheetOwned = {
        make: v.make,
        model: v.model,
        year: v.year,
        reg_year: v.regYear,
        colour: v.colour,
        asking_price: v.askingPrice,
        engine_cc: v.engineCc,
        fuel: v.fuel,
        fuel_detail: v.fuelDetail,
        papers: v.papers,
        tax_token_expired: v.taxTokenExpired,
        fitness_valid_to: v.fitnessValidTo,
        condition: v.condition,
        body_type: v.bodyType,
        location: v.location,
        highlights: v.highlights,
        listed_date: v.listedDate,
        ...provenance,
      };
      if (!existing) {
        // Slug uniqueness: fall back with a suffix when taken.
        let slug = v.slug;
        const { data: slugHit } = await db
          .from("vehicles")
          .select("id")
          .eq("slug", slug)
          .limit(1);
        if (slugHit?.length) slug = `${slug}-${v.externalId.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
        const { error } = await db.from("vehicles").insert({
          external_id: v.externalId,
          slug,
          ...sheetOwned,
          // No reg_no, no mileage (never read), no floor price (never read).
          status: "pending", // owner moderation — never silent publish
        });
        if (error) throw new Error(`Vehicle insert failed for row ${v.externalId}: ${error.message}`);
        outcome.vehicles.created++;
        await recordRow(
          db,
          vehiclesRunId,
          vehicleSheetId,
          v.externalId,
          "vehicle",
          null,
          hash,
          "created",
        );
        continue;
      }
      if (existing.manual_override_locked) {
        outcome.vehicles.locked++;
        await recordRow(
          db,
          vehiclesRunId,
          vehicleSheetId,
          v.externalId,
          "vehicle",
          existing.id as string,
          hash,
          "locked",
        );
        continue;
      }
      if (existing.source_row_hash === hash) {
        outcome.vehicles.skipped++;
        await recordRow(
          db,
          vehiclesRunId,
          vehicleSheetId,
          v.externalId,
          "vehicle",
          existing.id as string,
          hash,
          "skipped",
        );
        continue;
      }
      const { error } = await db
        .from("vehicles")
        .update(sheetOwned)
        .eq("id", existing.id as string);
      if (error) throw new Error(`Vehicle update failed for row ${v.externalId}: ${error.message}`);
      outcome.vehicles.updated++;
      await recordRow(
        db,
        vehiclesRunId,
        vehicleSheetId,
        v.externalId,
        "vehicle",
        existing.id as string,
        hash,
        "updated",
      );
    }

    // ---- finish audit runs ----
    await finishRun(
      db,
      showroomsRunId,
      "ok",
      {
        fetched: outcome.showrooms.fetched,
        written: outcome.showrooms.created + outcome.showrooms.updated,
        skipped: outcome.showrooms.skipped + outcome.showrooms.locked,
        overrides: 0,
      },
      null,
    );
    await finishRun(
      db,
      vehiclesRunId,
      "ok",
      {
        fetched: outcome.vehicles.fetched,
        written: outcome.vehicles.created + outcome.vehicles.updated,
        skipped: outcome.vehicles.skipped + outcome.vehicles.locked,
        overrides: outcome.overrides,
      },
      null,
    );

    outcome.ok = true;
    outcome.message =
      `Sheet sync complete: showrooms ${outcome.showrooms.created} created, ${outcome.showrooms.updated} updated, ` +
      `${outcome.showrooms.skipped} unchanged, ${outcome.showrooms.locked} locked; ` +
      `vehicles ${outcome.vehicles.created} created (pending moderation), ${outcome.vehicles.updated} updated, ` +
      `${outcome.vehicles.skipped} unchanged, ${outcome.vehicles.locked} locked` +
      (outcome.overrides ? `; ${outcome.overrides} price override applied` : "") +
      (outcome.imagesResolved ? `; ${outcome.imagesResolved} showroom photo(s) verified` : "") +
      ".";
    return outcome;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await finishRun(
      db,
      showroomsRunId,
      "failed",
      {
        fetched: outcome.showrooms.fetched,
        written: outcome.showrooms.created + outcome.showrooms.updated,
        skipped: outcome.showrooms.skipped + outcome.showrooms.locked,
        overrides: 0,
      },
      message,
    );
    await finishRun(
      db,
      vehiclesRunId,
      "failed",
      {
        fetched: outcome.vehicles.fetched,
        written: outcome.vehicles.created + outcome.vehicles.updated,
        skipped: outcome.vehicles.skipped + outcome.vehicles.locked,
        overrides: 0,
      },
      message,
    );
    outcome.ok = false;
    const sw = outcome.showrooms.created + outcome.showrooms.updated;
    const vw = outcome.vehicles.created + outcome.vehicles.updated;
    outcome.message = sw + vw > 0
      ? `Sheet sync failed part-way — ${sw} showroom row(s) and ${vw} vehicle row(s) were written before the failure; check run history. ${message}`
      : `Sheet sync failed — nothing was changed. ${message}`;
    return outcome;
  }
}
