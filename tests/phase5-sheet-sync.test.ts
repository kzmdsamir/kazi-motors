import { it, expect, vi, beforeEach, afterEach, describe } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

/**
 * Phase 5 — server sheet sync:
 *  A. pure unit tests with a mocked fetch (CSV parsing, fail-closed sheet
 *     fetch, privacy scrub, showroom/vehicle mapping, orchestration
 *     outcomes including "nothing written" failures);
 *  B. migration 0008 applied on top of 0001–0007 in PGlite (address
 *     nullability, initiated_by, index, grants) — file-only migration,
 *     never applied to production by this suite.
 */

const holder = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("@/lib/server/service", () => ({
  serviceClient: () => {
    if (!holder.db) throw new Error("service client unavailable in test");
    return holder.db;
  },
}));

import {
  parseCsv,
  fetchSheetCsv,
  scrubCheck,
  mapShowrooms,
  mapVehicles,
  runSheetSync,
} from "@/lib/server/sheet-sync";

const SHOW_CSV = [
  "Name,Sector,Address,Type,Phone,Rating,Hours,Source,Notes,Image",
  '"Uttara Motors","Sector 15","House 12, Road 3","Car Showroom","+8801712345678","4.5 (123)","10:00 - 20:00","Google","",""',
  '"Uttara Motors","Sector 16","House 99, Road 1","Car Showroom","01799999999","4.0 (50)","9:00 - 18:00","Google","",""',
  '"Delta Auto","Sector 12","","Car Showroom","","Not listed","","","",""',
].join("\n");

const VEH_HEADER = [
  "CarID","Model","Year","Reg Year","Reg No","Colour","Asking Price","Floor Price",
  "Mileage","Engine CC","Fuel/CNG","Papers","Photos","Clicks","Listed Places",
  "Listed Date","Status","Location","Contact","Commission","Notes/Defects",
].join(",");

const VEH_ACTIVE = [
  "SUC-001","Toyota Succeed Wagon","2018","2018","DHA-123456","White",'"650,000"','"550,000"',
  "45000","660",'"Petrol (1.5L)"','"Tax token expired 1 Jun 2026; Fitness valid to 5 Jun 2027"',
  "","","Uttara","2026-11-01","Active",'"Uttara Sector 15"',"01712345678","5","Chassis: ABC12345 owner: Mr X",
].join(",");

const VEH_INACTIVE = [
  "SUC-002","Toyota Probox","2019","2019","","Black","400000","","","660","Petrol",
  "Not stated","","","","2026-11-02","Inactive","Uttara","","","",
].join(",");

const VEH_CSV = [VEH_HEADER, VEH_ACTIVE, VEH_INACTIVE].join("\n");

function makeFetch(routes: Record<string, string>) {
  return vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    for (const [needle, body] of Object.entries(routes)) {
      if (url.includes(needle)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          url,
          text: () => Promise.resolve(body),
          headers: new Headers({ "content-type": "text/csv" }),
        } as unknown as Response);
      }
    }
    return Promise.resolve({
      ok: false,
      status: 404,
      url,
      text: () => Promise.resolve("not found"),
      headers: new Headers(),
    } as unknown as Response);
  });
}

type Row = Record<string, unknown>;
type Op = { table: string; mode: string; obj?: Row; opts?: unknown };

/** Minimal recording Supabase-like client covering every chain sheet-sync uses. */
function makeFakeDb(seed: { showrooms: Row[]; vehicles: Row[] }, ops: Op[]) {
  function from(table: string) {
    const state = {
      mode: "select" as "select" | "insert" | "update" | "upsert",
      payload: null as Row | null,
      eqF: null as [string, unknown] | null,
      inF: null as [string, unknown[]] | null,
      limit: null as number | null,
      single: false,
    };
    const resolve = async (): Promise<{ data: unknown; error: null }> => {
      if (state.mode === "select") {
        let data: Row[] =
          table === "showrooms" ? [...seed.showrooms] : table === "vehicles" ? [...seed.vehicles] : [];
        if (state.inF) data = data.filter((r) => (state.inF![1] as unknown[]).includes(r[state.inF![0]]));
        if (state.eqF) data = data.filter((r) => r[state.eqF![0]] === state.eqF![1]);
        if (state.limit != null) data = data.slice(0, state.limit);
        return { data, error: null };
      }
      if (state.mode === "insert" && table === "sheet_sync_runs") {
        return { data: { id: `run-${ops.length}` }, error: null };
      }
      return { data: null, error: null };
    };
    const b: Record<string, unknown> = {};
    b.select = (_cols?: string) => b;
    b.insert = (obj: Row) => {
      state.mode = "insert";
      state.payload = obj;
      ops.push({ table, mode: "insert", obj });
      return b;
    };
    b.update = (obj: Row) => {
      state.mode = "update";
      state.payload = obj;
      ops.push({ table, mode: "update", obj });
      return b;
    };
    b.upsert = (obj: Row, opts?: unknown) => {
      state.mode = "upsert";
      state.payload = obj;
      ops.push({ table, mode: "upsert", obj, opts });
      return b;
    };
    b.eq = (col: string, val: unknown) => {
      state.eqF = [col, val];
      return b;
    };
    b.in = (col: string, vals: unknown[]) => {
      state.inF = [col, vals];
      return b;
    };
    b.limit = (n: number) => {
      state.limit = n;
      return b;
    };
    b.single = () => resolve();
    b.then = (
      onF?: (v: { data: unknown; error: null }) => unknown,
      onR?: (e: unknown) => unknown,
    ) => resolve().then(onF, onR);
    return b;
  }
  return { from };
}

const ENV_KEYS = ["SHOWROOMS_SHEET_ID", "VEHICLES_SHEET_ID", "PRIVACY_DENYLIST_JSON"] as const;
function setEnv() {
  process.env.SHOWROOMS_SHEET_ID = "SHEET-SHOW";
  process.env.VEHICLES_SHEET_ID = "SHEET-VEH";
  process.env.PRIVACY_DENYLIST_JSON = JSON.stringify(["owner-secret-token"]);
}
function clearEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
}

beforeEach(() => {
  holder.db = null;
  setEnv();
});
afterEach(() => {
  clearEnv();
  vi.restoreAllMocks();
});

describe("A. sheet sync units (mocked fetch)", () => {
  it("parseCsv handles quotes, embedded commas, newlines and CRLF", () => {
    const rows = parseCsv('a,"b,c","line1\nline2","say ""hi"""\r\nd,e');
    expect(rows).toEqual([
      ["a", "b,c", "line1\nline2", 'say "hi"'],
      ["d", "e"],
    ]);
  });

  it("fetchSheetCsv fails closed on HTTP errors, HTML bodies and empty sheets", async () => {
    const notFound = makeFetch({});
    await expect(fetchSheetCsv("id", "Sheet1", notFound)).rejects.toThrow(
      "Sheet fetch failed (HTTP 404)",
    );

    const html = makeFetch({ id: "<html><body>Sign in</body></html>" });
    await expect(fetchSheetCsv("id", "Sheet1", html)).rejects.toThrow("HTML instead of CSV");

    const empty = makeFetch({ id: "Name,Sector\n" });
    await expect(fetchSheetCsv("id", "Sheet1", empty)).rejects.toThrow("No data rows");

    const ok = makeFetch({ id: "Name,Sector\nUttara,Sector 15\n" });
    const rows = await fetchSheetCsv("id", "Sheet1", ok);
    expect(rows).toHaveLength(2);
  });

  it("scrubCheck fails closed: missing/invalid denylist, denylist hits and private patterns", () => {
    expect(() => scrubCheck("clean", "nothing private here")).not.toThrow();

    delete process.env.PRIVACY_DENYLIST_JSON;
    expect(() => scrubCheck("x", "text")).toThrow("configuration missing");
    process.env.PRIVACY_DENYLIST_JSON = "{not json";
    expect(() => scrubCheck("x", "text")).toThrow("configuration unavailable");
    process.env.PRIVACY_DENYLIST_JSON = JSON.stringify(["owner-secret-token"]);
    expect(() => scrubCheck("x", "contains owner-secret-token inside")).toThrow(
      "Private content detected",
    );

    expect(() => scrubCheck("p", "call +8801712345678 now")).toThrow("PRIVACY VIOLATION");
    expect(() => scrubCheck("p", "chassis: ABC123")).toThrow("PRIVACY VIOLATION");
    expect(() => scrubCheck("p", "registered owner: someone")).toThrow("PRIVACY VIOLATION");
    expect(() => scrubCheck("p", "Dhaka Metro-1 area")).toThrow("PRIVACY VIOLATION");
    expect(() => scrubCheck("p", "floor price: 500000")).toThrow("PRIVACY VIOLATION");
  });

  it("mapShowrooms never copies Address/Phone/Notes and dedupes slugs", async () => {
    const fetchImpl = makeFetch({});
    const result = await mapShowrooms(parseCsv(SHOW_CSV), fetchImpl);
    expect(result.rows).toHaveLength(3);
    expect(result.rows.map((s) => s.slug)).toEqual([
      "uttara-motors",
      "uttara-motors-2",
      "delta-auto",
    ]);
    expect(result.rows[0].ratingValue).toBe(4.5);
    expect(result.rows[0].ratingCount).toBe(123);
    expect(result.rows[2].ratingValue).toBeNull();

    const json = JSON.stringify(result.rows);
    expect(json).not.toContain("House 12");
    expect(json).not.toContain("+8801712345678");
    expect(json).not.toContain("01799999999");
    // The mapped shape has no address/phone/notes keys at all.
    for (const row of result.rows) {
      expect(Object.keys(row).sort()).toEqual(
        [
          "hours",
          "image",
          "name",
          "ratingCount",
          "ratingValue",
          "sector",
          "slug",
          "source",
          "type",
        ].sort(),
      );
    }
    expect(fetchImpl).not.toHaveBeenCalled(); // empty Image column → no network
  });

  it("mapVehicles maps Active rows only, applies the SUC-001 override and never reads private columns", () => {
    const result = mapVehicles(parseCsv(VEH_CSV));
    expect(result.rows).toHaveLength(1);
    expect(result.skipped.map((s) => s.reason)).toEqual([
      'status is "Inactive", not Active',
    ]);

    const v = result.rows[0];
    expect(v.externalId).toBe("SUC-001");
    expect(v.make).toBe("Toyota");
    expect(v.model).toBe("Succeed Wagon");
    expect(v.slug).toBe("2018-toyota-succeed-wagon");
    expect(v.askingPrice).toBe(620000); // owner-confirmed override
    expect(result.overrides).toHaveLength(1);
    expect(result.overrides[0]).toMatchObject({
      vehicleId: "SUC-001",
      sheetValue: 650000,
      appliedValue: 620000,
    });
    expect(v.bodyType).toBe("Wagon");
    expect(v.condition).toBe("Used");
    expect(v.taxTokenExpired).toBe(true);
    expect(v.fitnessValidTo).toBe("5 Jun 2027");
    expect(v.location).toBe("Uttara Sector 15, Dhaka");
    expect(v.fuel).toBe("Petrol");
    expect(v.papers).toContain("Tax token expired 1 Jun 2026");

    // Never-read columns (Reg No / Floor / Contact / Commission / Notes) stay out.
    const json = JSON.stringify(result.rows);
    expect(json).not.toContain("DHA-123456");
    expect(json).not.toContain("550000");
    expect(json).not.toContain("01712345678");
    expect(json).not.toContain("Chassis:");
    expect(json).not.toContain("Mr X");
  });

  it("runSheetSync refuses to run without configuration (no fetch, no writes)", async () => {
    clearEnv();
    const fetchImpl = makeFetch({ "SHEET-SHOW": SHOW_CSV, "SHEET-VEH": VEH_CSV });
    const outcome = await runSheetSync("tester@example.invalid", fetchImpl);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain("Sheet sync not configured");
    expect(outcome.message).toContain("Nothing was changed");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(holder.db).toBeNull(); // serviceClient never reached
  });

  it("runSheetSync happy path: fetches both sheets, scrubs, upserts pending rows with provenance", async () => {
    const ops: Op[] = [];
    holder.db = makeFakeDb({ showrooms: [], vehicles: [] }, ops);
    const fetchImpl = makeFetch({ "SHEET-SHOW": SHOW_CSV, "SHEET-VEH": VEH_CSV });

    const outcome = await runSheetSync("tester@example.invalid", fetchImpl);
    expect(outcome.ok).toBe(true);
    expect(outcome.message).toContain("Sheet sync complete");
    expect(outcome.showrooms).toMatchObject({ fetched: 3, created: 3 });
    expect(outcome.vehicles).toMatchObject({ fetched: 2, created: 1 });
    expect(outcome.overrides).toBe(1);

    const runInserts = ops.filter((o) => o.table === "sheet_sync_runs" && o.mode === "insert");
    expect(runInserts).toHaveLength(2);
    expect(runInserts[0].obj).toMatchObject({
      status: "running",
      initiated_by: "tester@example.invalid",
      source_label: "Uttara showrooms sheet",
    });
    const runUpdates = ops.filter((o) => o.table === "sheet_sync_runs" && o.mode === "update");
    expect(runUpdates).toHaveLength(2);
    expect(runUpdates.every((o) => o.obj?.status === "ok")).toBe(true);

    const showroomInserts = ops.filter((o) => o.table === "showrooms" && o.mode === "insert");
    expect(showroomInserts).toHaveLength(3);
    for (const ins of showroomInserts) {
      expect(ins.obj).toMatchObject({ status: "pending", address: null });
      expect(ins.obj).toHaveProperty("source_spreadsheet_id", "SHEET-SHOW");
      expect(ins.obj).toHaveProperty("source_row_hash");
      expect(ins.obj).toHaveProperty("last_synced_at");
      expect(ins.obj).not.toHaveProperty("phone");
      expect(ins.obj).not.toHaveProperty("notes");
    }

    const vehicleInserts = ops.filter((o) => o.table === "vehicles" && o.mode === "insert");
    expect(vehicleInserts).toHaveLength(1);
    expect(vehicleInserts[0].obj).toMatchObject({
      external_id: "SUC-001",
      status: "pending",
      asking_price: 620000,
    });
    expect(vehicleInserts[0].obj).not.toHaveProperty("reg_no");
    expect(vehicleInserts[0].obj).not.toHaveProperty("floor_price");

    const records = ops.filter((o) => o.table === "sheet_sync_records" && o.mode === "upsert");
    expect(records.length).toBe(4); // 3 showrooms + 1 vehicle
    expect(records[0].opts).toMatchObject({
      onConflict: "source_spreadsheet_id,source_row_key",
    });

    // No private sheet content anywhere in what was written.
    const allWrites = JSON.stringify(ops);
    expect(allWrites).not.toContain("01712345678");
    expect(allWrites).not.toContain("+8801712345678");
    expect(allWrites).not.toContain("House 12");
    expect(allWrites).not.toContain("Chassis:");
  });

  it("runSheetSync privacy abort: a denylist hit in mapped data writes nothing but an honest failed run", async () => {
    const ops: Op[] = [];
    holder.db = makeFakeDb({ showrooms: [], vehicles: [] }, ops);
    process.env.PRIVACY_DENYLIST_JSON = JSON.stringify(["Sector 12"]); // fixture contains it
    const fetchImpl = makeFetch({ "SHEET-SHOW": SHOW_CSV, "SHEET-VEH": VEH_CSV });

    const outcome = await runSheetSync("tester@example.invalid", fetchImpl);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain("nothing was changed");
    expect(outcome.message).toContain("Private content detected");

    // Only audit rows: no showrooms/vehicles/records writes.
    expect(ops.filter((o) => o.table === "showrooms")).toHaveLength(0);
    expect(ops.filter((o) => o.table === "vehicles")).toHaveLength(0);
    expect(ops.filter((o) => o.table === "sheet_sync_records")).toHaveLength(0);
    const runUpdates = ops.filter((o) => o.table === "sheet_sync_runs" && o.mode === "update");
    expect(runUpdates).toHaveLength(2);
    expect(runUpdates.every((o) => o.obj?.status === "failed")).toBe(true);
  });

  it("runSheetSync fetch failure fails closed with digit-redacted audit error", async () => {
    const ops: Op[] = [];
    holder.db = makeFakeDb({ showrooms: [], vehicles: [] }, ops);
    const fetchImpl = makeFetch({}); // every URL 404s

    const outcome = await runSheetSync("tester@example.invalid", fetchImpl);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain("Sheet sync failed — nothing was changed");
    expect(ops.filter((o) => o.table === "showrooms")).toHaveLength(0);
    const runUpdates = ops.filter((o) => o.table === "sheet_sync_runs" && o.mode === "update");
    expect(runUpdates).toHaveLength(2);
    for (const u of runUpdates) {
      expect(u.obj?.status).toBe("failed");
      expect(String(u.obj?.error)).not.toMatch(/\d{5,}/); // digit runs redacted
    }
  });
});

describe("B. migration 0008 (PGlite, file-only)", () => {
  it(
    "0008 applies on top of 0001–0007 idempotently: address nullable, initiated_by, index and grants",
    async () => {
      const db = new PGlite();
      let step = "harness";
      try {
        await db.exec(`create role anon;create role authenticated;create role service_role;
 create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.role() returns text language sql stable as $$select current_setting('request.jwt.claim.role',true)$$;
 grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
 alter default privileges in schema public grant all on tables to anon,authenticated;
 alter default privileges in schema public grant execute on functions to anon,authenticated;
 create publication supabase_realtime;`);
        for (const name of [
          "0001_init",
          "0002_auctions",
          "0003_rls",
          "0004_backend_foundations",
          "0005_admin_inquiries",
          "0006_showroom_portal",
          "0007_auctions",
        ]) {
          await db.exec(
            fs
              .readFileSync(`supabase/migrations/${name}.sql`, "utf8")
              .replace('create extension if not exists "pgcrypto";', ""),
          );
        }
        await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));

        step = "0008 first apply";
        await db.exec(
          fs
            .readFileSync("supabase/migrations/0008_sheet_sync.sql", "utf8")
            .replace('create extension if not exists "pgcrypto";', ""),
        );

        step = "0008 structural changes";
        const addr = await db.query<{ is_nullable: string }>(
          `select is_nullable from information_schema.columns
           where table_schema='public' and table_name='showrooms' and column_name='address'`,
        );
        expect(addr.rows[0]?.is_nullable).toBe("YES");

        const init = await db.query<{ column_name: string }>(
          `select column_name from information_schema.columns
           where table_schema='public' and table_name='sheet_sync_runs' and column_name='initiated_by'`,
        );
        expect(init.rows).toHaveLength(1);

        const idx = await db.query<{ indexname: string }>(
          `select indexname from pg_indexes
           where schemaname='public' and indexname='sheet_sync_records_run_idx'`,
        );
        expect(idx.rows).toHaveLength(1);
        const fk = await db.query<{ delete_rule: string }>(
          `select rc.delete_rule
           from information_schema.referential_constraints rc
           join information_schema.table_constraints tc
             on tc.constraint_name = rc.constraint_name
            and tc.constraint_schema = rc.constraint_schema
           join information_schema.key_column_usage kcu
             on kcu.constraint_name = tc.constraint_name
            and kcu.constraint_schema = tc.constraint_schema
           where tc.table_name = 'sheet_sync_records'
             and tc.constraint_type = 'FOREIGN KEY'
             and kcu.column_name = 'run_id'`,
        );
        expect(fk.rows[0]?.delete_rule).toBe("CASCADE");

        step = "0008 idempotency (second apply)";
        await db.exec(
          fs
            .readFileSync("supabase/migrations/0008_sheet_sync.sql", "utf8")
            .replace('create extension if not exists "pgcrypto";', ""),
        );

        step = "0008 grants";
        const anonSelect = await db.query<{ ok: boolean }>(
          `select has_table_privilege('anon','public.sheet_sync_runs','select') as ok`,
        );
        expect(anonSelect.rows[0]?.ok).toBe(false);
        const authSelect = await db.query<{ ok: boolean }>(
          `select has_table_privilege('authenticated','public.sheet_sync_runs','select') as ok`,
        );
        expect(authSelect.rows[0]?.ok).toBe(true);
        const publicSelect = await db.query<{ ok: boolean }>(
          `select has_table_privilege('public','public.sheet_sync_runs','select') as ok`,
        );
        expect(publicSelect.rows[0]?.ok).toBe(false);

        step = "0008 functional: address is now optional";
        const room = await db.query<{ id: string }>(
          `insert into public.showrooms(slug,name,sector,type,address)
           values ('p5-test-room','Phase 5 Test Room','Sector 15','Car Showroom','')
           returning id`,
        );
        expect(room.rows).toHaveLength(1);
        await db.query(`delete from public.showrooms where slug='p5-test-room'`);
      } catch (err) {
        throw new Error(
          `${step}: ${err instanceof Error ? err.message : String(err)}`,
        );
      } finally {
        await db.close();
      }
    },
    120_000,
  );
});
