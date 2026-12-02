#!/usr/bin/env node
/**
 * sync-sheets.mjs — Google Sheets -> src/data/*.json (KZ MOTORS marketplace)
 *
 * Deterministic, idempotent. No new dependencies (Node stdlib only).
 * Run from the repo root:  node scripts/sync-sheets.mjs
 *
 * Sources (already verified — this script only re-fetches, it never invents):
 *  - Showrooms: sheet 13hE1gEbEjS0JmsvOin6T22s1LVwuGXBcBcrHengRU84
 *    ("Uttara Car Showrooms — A-Z"), range 'Master — All Uttara A-Z'!A1:I200
 *  - Vehicles:  sheet 12MpNmfJPbM-tQ6zDyBzs9HZRBbC_QasavDRy4D66xZ4
 *    (Car Sales MVP), range Inventory!A1:U10
 *
 * Outputs:
 *  - src/data/showrooms.json   (140 rows, sheet order)
 *  - src/data/vehicles.json    (2 rows — kz's own Succeed + Probox, KZ Motors house stock)
 *  - src/data/sync-meta.json   (generatedAt, friendly source labels, ranges, counts, skipped, overrides, row hashes)
 *    NOTE: spreadsheet IDs are NEVER written into sync-meta.json or any
 *    public JSON — they live only in this script (which needs them to fetch)
 *    and are shown in /admin only as friendly labels ("Uttara showrooms
 *    sheet", "Car Sales MVP sheet"). Floor prices (sheet column 7) and
 *    click counts (column 13) are NEVER copied into the public JSON either:
 *    floor prices are kz's private walk-away prices and stay in the sheet
 *    only; the click figures have no verifiable source.
 *
 * PRIVACY — the generated public JSONs must NEVER contain:
 *   personal phone 01884382430, chassis NCP51-0050437, engine 1NZ-B013388,
 *   owner name "Sabbir". The vehicle mapping deliberately does NOT copy the
 *   sheet's Contact / Notes-Defects columns. A scrub check runs before every
 *   write and aborts the sync if a forbidden string is found.
 *
 * SHOWROOM PRIVACY — showroom phone numbers and street addresses stay in
 *   the Google Sheet ONLY and never reach the public JSON: mapShowrooms
 *   deliberately does NOT copy the sheet's Address / Phone columns into
 *   the output (they are read only to be discarded). The public directory
 *   shows names, sectors, types, ratings and hours; enquiries go through
 *   KZ MOTORS on WhatsApp.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(REPO_ROOT, "src", "data");
const GWS_CLI = "/opt/hatch/bin/hatch_gws_cli";

// ---------------------------------------------------------------------------
// Source sheets
// ---------------------------------------------------------------------------
const SHOWROOMS_SHEET_ID = "13hE1gEbEjS0JmsvOin6T22s1LVwuGXBcBcrHengRU84";
const SHOWROOMS_RANGE = "'Master — All Uttara A-Z'!A1:I200";
const VEHICLES_SHEET_ID = "12MpNmfJPbM-tQ6zDyBzs9HZRBbC_QasavDRy4D66xZ4";
const VEHICLES_RANGE = "Inventory!A1:U10";

// ---------------------------------------------------------------------------
// PRICE OVERRIDE — READ THIS BEFORE EDITING
// ---------------------------------------------------------------------------
// The Car Sales MVP sheet still lists the Toyota Succeed (SUC-001) asking
// price as ৳650,000, but kz has CONFIRMED the current asking price is
// ৳620,000 (see MEMORY.md / phase1-audit.md §4.4 — "sheet is stale").
// The sync therefore overrides the sheet value to 620000 and logs a loud
// warning whenever the sheet value differs, so the stale cell is never
// silently published. Do NOT "fix" this by removing the override — fix the
// sheet, and the warning will stop firing.
const SUCCEED_ASKING_PRICE_OVERRIDE = 620000;
const SUCCEED_ID = "SUC-001";

// ---------------------------------------------------------------------------
// Privacy scrub — forbidden in ALL generated public JSON
// ---------------------------------------------------------------------------
const FORBIDDEN_STRINGS = [
  "01884382430", // kz's personal phone (business WhatsApp is 01625222458)
  "NCP51-0050437", // Succeed chassis number
  "1NZ-B013388", // Succeed engine number
  "Sabbir", // owner name on the Succeed papers
];

function scrubCheck(label, text) {
  for (const bad of FORBIDDEN_STRINGS) {
    if (text.includes(bad)) {
      throw new Error(
        `PRIVACY VIOLATION in ${label}: forbidden string ${JSON.stringify(bad)} present. Aborting sync — no files written.`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
const bdt = new Intl.NumberFormat("en-IN");
const formatBDT = (n) => `৳ ${bdt.format(n)}`;

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function slugify(text) {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/** Stable kebab-case slug; duplicates get -2, -3, ... in sheet order. */
function uniqueSlug(base, seen) {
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

function nullIfNotListed(value) {
  const v = (value ?? "").trim();
  if (!v || /^not listed/i.test(v)) return null;
  return v;
}

/** Parse "4.4 (17)" -> { value: 4.4, count: 17 }; "Not listed" -> nulls. */
function parseRating(raw) {
  const text = (raw ?? "").trim();
  if (!text || /^not listed/i.test(text)) return { value: null, count: null };
  const m = text.match(/(\d+(?:\.\d+)?)\s*\((\d+)\)/);
  if (!m) return { value: null, count: null };
  return { value: Number(m[1]), count: Number(m[2]) };
}

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------
function fetchRange(spreadsheetId, range) {
  const params = JSON.stringify({ spreadsheetId, range });
  const stdout = execFileSync(
    GWS_CLI,
    ["sheets", "spreadsheets", "values", "get", "--params", params],
    { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 },
  );
  const parsed = JSON.parse(stdout);
  if (!Array.isArray(parsed.values)) {
    throw new Error(`No "values" array returned for range ${range}`);
  }
  return parsed.values;
}

// ---------------------------------------------------------------------------
// Mapping — showrooms
// Columns: Name | Sector | Address | Type | Phone | Google rating | Hours | Source | Notes
// ---------------------------------------------------------------------------
function mapShowrooms(rows) {
  const seenSlugs = new Set();
  const showrooms = [];
  const skipped = [];
  const hashes = {};

  // rows[0] is the header; some data rows are short (Notes cell empty) — pad.
  for (let i = 1; i < rows.length; i++) {
    const sheetRow = i + 1; // 1-based sheet row number
    const r = [...rows[i]];
    while (r.length < 9) r.push("");
    const [name, sector, address, type, phone, rating, hours, source, notes] = r.map(
      (c) => (c ?? "").trim(),
    );

    if (!name) {
      skipped.push({ source: "showrooms", sheetRow, reason: "empty name" });
      continue;
    }

    const { value: ratingValue, count: ratingCount } = parseRating(rating);
    // PRIVACY: the sheet's Address and Phone columns are deliberately
    // NOT copied into the public JSON — they stay in the sheet only.
    // `address` and `phone` are destructured above only so the column
    // positions stay aligned; they are never written to the object.
    void address;
    void phone;
    const showroom = {
      slug: uniqueSlug(slugify(name), seenSlugs),
      name,
      sector,
      type,
      ratingValue,
      ratingCount,
      hours: nullIfNotListed(hours),
      source,
      notes: notes || null,
      // No showroom-mapped vehicles exist in any source sheet; the 2 cars
      // are KZ Motors house stock (seller "KZ Motors"), not showroom stock.
      vehicleCount: 0,
      auctionCount: 0,
    };
    hashes[showroom.slug] = sha256(JSON.stringify(showroom));
    showrooms.push(showroom);
  }
  return { showrooms, skipped, hashes };
}

// ---------------------------------------------------------------------------
// Mapping — vehicles
// Columns: CarID | Model | Year | Reg Year | Reg No | Colour | Asking Price BDT |
//   Floor Price BDT | Mileage | Engine CC | Fuel / CNG | Papers Status |
//   Photos Count | Clicks 14 days | Listed Places | Listed Date | Status |
//   Location | Contact | Commission Agreed BDT | Notes / Defects
// NOTE: Contact and Notes/Defects columns are NEVER copied into the output
// (they hold the personal phone, chassis/engine numbers and owner name).
// ---------------------------------------------------------------------------
function mapVehicles(rows) {
  const vehicles = [];
  const skipped = [];
  const hashes = {};
  const overrides = [];

  for (let i = 1; i < rows.length; i++) {
    const sheetRow = i + 1;
    const r = [...rows[i]];
    while (r.length < 21) r.push("");
    const c = r.map((v) => (v ?? "").trim());
    // Column indices (Inventory tab header):
    // 0 CarID | 1 Model | 2 Year | 3 Reg Year | 4 Reg No | 5 Colour |
    // 6 Asking Price BDT | 7 Floor Price BDT | 8 Mileage | 9 Engine CC |
    // 10 Fuel / CNG | 11 Papers Status | 12 Photos Count | 13 Clicks 14 days |
    // 14 Listed Places | 15 Listed Date | 16 Status | 17 Location |
    // 18 Contact | 19 Commission Agreed BDT | 20 Notes / Defects
    // NOTE: columns 7 (Floor Price), 8 (Mileage), 13 (Clicks 14 days),
    // 18, 19, 20 are NEVER copied into the output. Floor prices are kz's
    // private walk-away prices (sheet only); clicks have no verifiable
    // source; mileage is not stated; contact/commission/notes hold the
    // personal phone, chassis/engine numbers and owner name.
    const carId = c[0];
    const modelRaw = c[1];
    const yearRaw = c[2];
    const regYearRaw = c[3];
    const regNo = c[4];
    const colour = c[5];
    const askingRaw = c[6];
    // c[7] is the sheet's Floor Price — deliberately NOT read: it is kz's
    // private walk-away price and must never reach the public JSON.
    const engineCcRaw = c[9];
    const fuelRaw = c[10];
    const papersRaw = c[11];
    // c[13] is the sheet's "Clicks 14 days" — deliberately NOT read: the
    // figures have no verifiable source (no analytics on the site).
    const listedDate = c[15];
    const statusRaw = c[16];
    const locationRaw = c[17];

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
      // PRICE OVERRIDE: sheet says ৳650,000; kz's confirmed current asking
      // price is ৳620,000. Publish the confirmed price, warn loudly.
      console.warn(
        `WARNING: Succeed (${SUCCEED_ID}) sheet asking price is ${formatBDT(sheetAsking)} ` +
          `but kz's confirmed current asking price is ${formatBDT(SUCCEED_ASKING_PRICE_OVERRIDE)}. ` +
          `Overriding to ${formatBDT(SUCCEED_ASKING_PRICE_OVERRIDE)} — update the sheet to stop this warning.`,
      );
      overrides.push({
        vehicleId: carId,
        field: "askingPrice",
        sheetValue: sheetAsking,
        appliedValue: SUCCEED_ASKING_PRICE_OVERRIDE,
        reason:
          "Sheet is stale: kz confirmed the current Succeed asking price is ৳620,000 (see MEMORY.md / phase1-audit.md §4.4).",
      });
      askingPrice = SUCCEED_ASKING_PRICE_OVERRIDE;
    }

    // Papers: sheet says "Tax token EXPIRED 1 Jun 2026; fitness valid to 10 Mar 2028"
    // for the Succeed, "All updated" for the Probox.
    const taxTokenExpired = /expired/i.test(papersRaw);
    const fitnessMatch = papersRaw.match(/fitness valid to\s+(\d{1,2}\s+\w+\s+\d{4})/i);
    const fitnessValidTo = fitnessMatch ? fitnessMatch[1] : null;
    let papers;
    if (taxTokenExpired) {
      const taxMatch = papersRaw.match(/tax token expired\s+(\d{1,2}\s+\w+\s+\d{4})/i);
      const taxDate = taxMatch ? taxMatch[1] : "expired";
      papers = `Tax token expired ${taxDate} — renew before sale. Fitness valid to ${fitnessValidTo ?? "unknown"}.`;
    } else {
      papers = "All updated";
    }

    // Fuel detail: strip the trailing "(kz 15 Nov...)" style parenthetical.
    const fuelDetail = fuelRaw.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const fuel = /cng/i.test(fuelRaw) ? "CNG" : "Petrol";

    const highlights = [];
    if (/engine and ac fully cold/i.test(r.join(" "))) {
      highlights.push("Engine and AC fully cold");
    }

    const vehicle = {
      id: carId,
      slug: `${year}-${slugify(`${make} ${model}`)}`,
      make,
      model,
      year,
      regYear: Number(regYearRaw),
      regNo,
      colour,
      askingPrice,
      mileageKm: null, // NOT STATED in the sheet — never invent a mileage.
      engineCc: Number(engineCcRaw),
      fuel,
      fuelDetail,
      papers,
      taxTokenExpired,
      fitnessValidTo,
      condition: "Used",
      transmission: null, // not in the sheet — never invent.
      bodyType: "Wagon", // Succeed / Probox factual body style.
      location: /^uttara sector 15/i.test(locationRaw)
        ? "Uttara Sector 15, Dhaka"
        : locationRaw,
      seller: "KZ Motors",
      status: "Available",
      listedDate,
      highlights,
      // Photos are NOT in the sheet: they are verified locally and wired
      // by hand (see ~/workspace/kazi-motors/data/photo-manifest.json).
      // main() re-attaches the existing `photos` arrays (loadExistingPhotos)
      // after mapping, so a re-sync never drops them.
    };
    hashes[vehicle.id] = sha256(JSON.stringify(vehicle));
    vehicles.push(vehicle);
  }
  return { vehicles, skipped, hashes, overrides };
}

// ---------------------------------------------------------------------------
// Photos sidecar — hand-verified photos are NOT in the sheet.
// ---------------------------------------------------------------------------
// src/data/vehicles.json carries a `photos` array per vehicle, wired by
// hand from the verified photo manifest (~/workspace/kazi-motors/data/
// photo-manifest.json). A re-sync regenerates vehicles.json from the sheet,
// so this loader preserves the existing photos and re-attaches them after
// mapping, keyed by vehicle id. If a vehicle has no photos entry yet, it
// gets an empty array (honest "Photos coming soon" state).
import { existsSync, readFileSync } from "node:fs";

function loadExistingPhotos() {
  const file = path.join(DATA_DIR, "vehicles.json");
  if (!existsSync(file)) return {};
  try {
    const current = JSON.parse(readFileSync(file, "utf8"));
    const out = {};
    for (const v of current) {
      if (v && v.id) out[v.id] = Array.isArray(v.photos) ? v.photos : [];
    }
    return out;
  } catch {
    return {};
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main() {
  const showroomRows = fetchRange(SHOWROOMS_SHEET_ID, SHOWROOMS_RANGE);
  const vehicleRows = fetchRange(VEHICLES_SHEET_ID, VEHICLES_RANGE);

  const existingPhotos = loadExistingPhotos();
  const showroomResult = mapShowrooms(showroomRows);
  const vehicleResult = mapVehicles(vehicleRows);
  for (const v of vehicleResult.vehicles) {
    v.photos = existingPhotos[v.id] ?? [];
  }

  const showroomsJson = JSON.stringify(showroomResult.showrooms, null, 2) + "\n";
  const vehiclesJson = JSON.stringify(vehicleResult.vehicles, null, 2) + "\n";

  // Privacy gate — abort before writing anything if a forbidden string
  // slipped through (e.g. a future sheet edit adds it to a copied column).
  scrubCheck("showrooms.json", showroomsJson);
  scrubCheck("vehicles.json", vehiclesJson);

  const meta = {
    generatedAt: new Date().toISOString(),
    // Friendly source labels only — spreadsheet IDs never leave this script.
    sources: {
      showrooms: "Uttara showrooms sheet",
      vehicles: "Car Sales MVP sheet",
    },
    ranges: { showrooms: SHOWROOMS_RANGE, vehicles: VEHICLES_RANGE },
    rowCounts: {
      showroomsFetched: showroomRows.length - 1,
      showroomsWritten: showroomResult.showrooms.length,
      vehiclesFetched: vehicleRows.length - 1,
      vehiclesWritten: vehicleResult.vehicles.length,
    },
    skipped: [...showroomResult.skipped, ...vehicleResult.skipped],
    overrides: vehicleResult.overrides,
    hashes: {
      showrooms: showroomResult.hashes,
      vehicles: vehicleResult.hashes,
    },
  };

  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(path.join(DATA_DIR, "showrooms.json"), showroomsJson, "utf8");
  writeFileSync(path.join(DATA_DIR, "vehicles.json"), vehiclesJson, "utf8");
  writeFileSync(
    path.join(DATA_DIR, "sync-meta.json"),
    JSON.stringify(meta, null, 2) + "\n",
    "utf8",
  );

  console.log("KZ MOTORS sheet sync complete.");
  console.log(`  Showrooms: ${meta.rowCounts.showroomsWritten} written ` +
    `(${meta.rowCounts.showroomsFetched} fetched, ${showroomResult.skipped.length} skipped)`);
  console.log(`  Vehicles:  ${meta.rowCounts.vehiclesWritten} written ` +
    `(${meta.rowCounts.vehiclesFetched} fetched, ${vehicleResult.skipped.length} skipped)`);
  console.log(`  Overrides: ${meta.overrides.length}`);
  for (const o of meta.overrides) {
    console.log(`    - ${o.vehicleId} ${o.field}: sheet ${o.sheetValue} -> applied ${o.appliedValue}`);
  }
  console.log(`  Outputs: src/data/showrooms.json, src/data/vehicles.json, src/data/sync-meta.json`);
  console.log(`  Generated at: ${meta.generatedAt}`);
}

main();
