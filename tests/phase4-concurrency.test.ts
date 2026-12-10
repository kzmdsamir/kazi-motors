import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

/**
 * Phase 4 bidding concurrency: runs against a REAL PostgreSQL 17 server
 * (the @embedded-postgres/linux-x64 devDependency) with genuinely
 * parallel connections, so SELECT ... FOR UPDATE behaviour is exercised
 * the way production Supabase would exercise it. PGlite is
 * single-connection and cannot prove lock behaviour — this file does.
 *
 * dev-only dependency: never imported by application code.
 */
const BIN = path.resolve("node_modules/@embedded-postgres/linux-x64/native/bin");
const LIB = path.resolve("node_modules/@embedded-postgres/linux-x64/native/lib");
const hasPg = fs.existsSync(path.join(BIN, "initdb"));
if (hasPg && fs.existsSync(LIB)) {
  process.env.LD_LIBRARY_PATH = [LIB, process.env.LD_LIBRARY_PATH ?? ""]
    .filter(Boolean)
    .join(path.delimiter);
}


const datadir = path.resolve(`.cache/pg-concurrency-${process.pid}`);
let port = 0;
const pgctl = (args: string[]) =>
  spawnSync(path.join(BIN, "pg_ctl"), args, { encoding: "utf8", env: process.env });

const connect = async (role = "postgres", sub?: string) => {
  const c = new Client({ host: "127.0.0.1", port, user: "postgres", database: "postgres" });
  await c.connect();
  await c.query(`set role ${role}`);
  if (sub !== undefined)
    await c.query(`select set_config('request.jwt.claim.sub',$1,false)`, [sub]);
  return c;
};
const asSuper = async () => {
  const c = new Client({ host: "127.0.0.1", port, user: "postgres", database: "postgres" });
  await c.connect();
  return c;
};

const uid = (n: number) => `30000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe.skipIf(!hasPg)("Phase 4 concurrency (real PostgreSQL 17)", () => {
beforeAll(async () => {
  fs.mkdirSync(datadir, { recursive: true });
  let started = false;
  for (let attempt = 0; attempt < 5 && !started; attempt++) {
    port = 56000 + Math.floor(Math.random() * 3000);
    const init = spawnSync(path.join(BIN, "initdb"), ["-D", datadir, "-U", "postgres", "-A", "trust"], {
      encoding: "utf8",
      env: process.env,
    });
    if (init.status !== 0) throw new Error(`initdb failed: ${init.stderr}`);
    const ctl = pgctl([
      "start",
      "-D",
      datadir,
      "-o",
      `-p ${port} -k ${datadir} -h 127.0.0.1`,
      "-l",
      path.join(datadir, "server.log"),
    ]);
    started = ctl.status === 0;
    if (!started) fs.rmSync(datadir, { recursive: true, force: true });
  }
  if (!started) throw new Error("could not start test PostgreSQL");
  // wait until connectable
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) {
    try {
      const c = await asSuper();
      await c.query("select 1");
      await c.end();
      ready = true;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  if (!ready) throw new Error("test PostgreSQL never became ready");

  const c = await asSuper();
  await c.query(`create role anon;create role authenticated;create role service_role;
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
    const sql = fs
      .readFileSync(`supabase/migrations/${name}.sql`, "utf8")
      .replace('create extension if not exists "pgcrypto";', "");
    await c.query(sql);
  }
  await c.query(fs.readFileSync("supabase/seed.sql", "utf8"));
  // profiles for 20 bidders + one admin (trigger creates profile rows)
  const values: string[] = [];
  for (let i = 1; i <= 21; i++)
    values.push(`('${uid(i)}','u${i}@fixture.invalid')`);
  await c.query(`insert into auth.users(id,email) values ${values.join(",")}`);
  await c.query(`update public.profiles set role='Administrator' where id='${uid(21)}'`);
  await c.end();
}, 180000);

afterAll(async () => {
  try {
    pgctl(["stop", "-D", datadir, "-m", "immediate"]);
  } finally {
    fs.rmSync(datadir, { recursive: true, force: true });
  }
});

// deterministic shuffle so runs are reproducible
function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = 1234567;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function mkAuction(
  id: string,
  opts: { status: string; starts: string; ends: string; starting?: number; reserve?: number | null },
) {
  const c = await asSuper();
  // expressions are hardcoded test literals, inlined so SQL evaluates them
  await c.query(
    `insert into public.auctions(id,vehicle_id,showroom_id,status,starting_price,reserve_price,min_increment,starts_at,ends_at,created_by)
     values('${id}',(select id from public.vehicles order by slug limit 1),null,'${opts.status}',
       ${opts.starting ?? 500000},${opts.reserve ?? "null"},5000,${opts.starts},${opts.ends},'${uid(21)}')`,
  );
  await c.end();
}

const A1 = "41000000-0000-4000-8000-000000000001",
  A2 = "41000000-0000-4000-8000-000000000002",
  A3 = "41000000-0000-4000-8000-000000000003",
  A4 = "41000000-0000-4000-8000-000000000004",
  A5 = "41000000-0000-4000-8000-000000000005",
  A6 = "41000000-0000-4000-8000-000000000006";

it(
  "parallel distinct bids serialise: no lost updates, global max wins",
  async () => {
    await mkAuction(A1, {
      status: "live",
      starts: "now()-interval '1 minute'",
      ends: "now()+interval '1 hour'",
    });
    const amounts = shuffled(20).map((i) => 500000 + i * 5000); // bidder order randomised
    const results = await Promise.all(
      amounts.map(async (amount, idx) => {
        const c = await connect("authenticated", uid(idx + 1));
        try {
          const r = await c.query("select public.place_bid($1,$2) r", [A1, amount]);
          return { ok: true as const, amount, res: (r.rows[0].r as { bid_count: number }) };
        } catch (e) {
          return { ok: false as const, amount, err: (e as Error).message };
        } finally {
          await c.end();
        }
      }),
    );
    const accepted = results.filter((r) => r.ok);
    const rejected = results.filter((r) => !r.ok);
    expect(accepted.length).toBeGreaterThanOrEqual(1);
    for (const r of rejected) expect(r.err).toContain("bid must be at least");

    const c = await asSuper();
    const auc = (
      await c.query<{ current_highest_bid: number; current_highest_bidder: string; bid_count: number }>(
        "select current_highest_bid,current_highest_bidder,bid_count from public.auctions where id=$1",
        [A1],
      )
    ).rows[0];
    const bidRows = (
      await c.query<{ n: number }>("select count(*)::int n from public.bids where auction_id=$1", [A1])
    ).rows[0].n;
    await c.end();
    const maxAmount = Math.max(...amounts);
    // the global maximum always clears the minimum under the lock — a lost
    // update would surface as bid_count != rows or a lower highest bid
    expect(auc.current_highest_bid).toBe(maxAmount);
    expect(auc.bid_count).toBe(bidRows);
    expect(auc.bid_count).toBe(accepted.length);
    expect(auc.current_highest_bidder).toBe(uid(amounts.indexOf(maxAmount) + 1));
  },
  120000,
);

it(
  "identical-amount stampede: exactly one bid wins the lock",
  async () => {
    await mkAuction(A2, {
      status: "live",
      starts: "now()-interval '1 minute'",
      ends: "now()+interval '1 hour'",
    });
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        (async () => {
          const c = await connect("authenticated", uid(idx + 1));
          try {
            await c.query("select public.place_bid($1,$2)", [A2, 500000]);
            return { ok: true };
          } catch (e) {
            return { ok: false, err: (e as Error).message };
          } finally {
            await c.end();
          }
        })(),
      ),
    );
    const accepted = results.filter((r) => r.ok).length;
    expect(accepted).toBe(1);
    for (const r of results)
      if (!r.ok) expect((r as { err: string }).err).toContain("bid must be at least");
    const c = await asSuper();
    const auc = (
      await c.query<{ bid_count: number; current_highest_bid: number }>(
        "select bid_count,current_highest_bid from public.auctions where id=$1",
        [A2],
      )
    ).rows[0];
    await c.end();
    expect(auc.bid_count).toBe(1);
    expect(auc.current_highest_bid).toBe(500000);
  },
  120000,
);

it(
  "closer finalises an expired auction exactly once under parallel runs",
  async () => {
    await mkAuction(A3, {
      status: "live",
      starts: "now()-interval '1 minute'",
      ends: "now()-interval '1 second'",
    });
    // seed a highest bid so the outcome is 'sold'
    const s = await asSuper();
    await s.query(
      `update public.auctions set current_highest_bid=550000,current_highest_bidder=$1,bid_count=1 where id=$2`,
      [uid(1), A3],
    );
    await s.query(`insert into public.bids(auction_id,bidder_id,amount) values($1,$2,550000)`, [A3, uid(1)]);
    await s.end();

    const closers = Array.from({ length: 10 }, () =>
      (async () => {
        const c = await connect("service_role");
        try {
          const r = await c.query("select public.close_auction($1) r", [A3]);
          return (r.rows[0].r as { outcome: string }).outcome;
        } finally {
          await c.end();
        }
      })(),
    );
    const processors = Array.from({ length: 10 }, () =>
      (async () => {
        const c = await connect("anon");
        try {
          const r = await c.query("select public.process_auctions() r");
          return (r.rows[0].r as { closed: number }).closed;
        } finally {
          await c.end();
        }
      })(),
    );
    const [closeOutcomes, closedCounts] = await Promise.all([
      Promise.all(closers),
      Promise.all(processors),
    ]);
    // exactly one performer across BOTH pools, whoever wins the lock
    const directCloses = closeOutcomes.filter((o) => o === "sold" || o === "ended").length;
    expect(directCloses + closedCounts.reduce((a, b) => a + b, 0)).toBe(1);
    expect(closeOutcomes.filter((o) => o === "already_closed")).toHaveLength(10 - directCloses);

    const c = await asSuper();
    expect(
      (await c.query<{ n: number }>("select count(*)::int n from auction_winners where auction_id=$1", [A3])).rows[0].n,
    ).toBe(1);
    expect(
      (await c.query<{ n: number }>("select count(*)::int n from auction_events where auction_id=$1 and kind='closed'", [A3])).rows[0].n,
    ).toBe(1);
    expect(
      (await c.query<{ n: number }>("select count(*)::int n from notifications where kind='auction_won'")).rows[0].n,
    ).toBe(1);
    expect(
      (await c.query<{ status: string }>("select status from public.auctions where id=$1", [A3])).rows[0].status,
    ).toBe("sold");
    await c.end();
  },
  120000,
);

it(
  "racing a bid against the closer on an expired auction: bid always rejected, close exactly once",
  async () => {
    await mkAuction(A4, {
      status: "live",
      starts: "now()-interval '1 minute'",
      ends: "now()-interval '1 second'",
    });
    const s4 = await asSuper();
    await s4.query(
      `update public.auctions set current_highest_bid=560000,current_highest_bidder=$1,bid_count=1 where id=$2`,
      [uid(2), A4],
    );
    await s4.query(`insert into public.bids(auction_id,bidder_id,amount) values($1,$2,560000)`, [A4, uid(2)]);
    await s4.end();
    const rounds = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        (async () => {
          const [bid, close] = await Promise.all([
            (async () => {
              const c = await connect("authenticated", uid(i + 1));
              try {
                await c.query("select public.place_bid($1,$2)", [A4, 500000 + i * 5000]);
                return { ok: true };
              } catch (e) {
                return { ok: false, err: (e as Error).message };
              } finally {
                await c.end();
              }
            })(),
            (async () => {
              const c = await connect("service_role");
              try {
                const r = await c.query("select public.close_auction($1) r", [A4]);
                return (r.rows[0].r as { outcome: string }).outcome;
              } finally {
                await c.end();
              }
            })(),
          ]);
          return { bid, close };
        })(),
      ),
    );
    for (const r of rounds) {
      expect(r.bid.ok).toBe(false);
      // rejected either against the still-live row or the terminal one
      if (!r.bid.ok)
        expect(["auction has ended", "auction is not live"]).toContain(r.bid.err);
      expect(["sold", "ended", "already_closed"]).toContain(r.close);
    }
    expect(rounds.filter((r) => r.close === "sold" || r.close === "ended")).toHaveLength(1);

    const c = await asSuper();
    expect(
      (await c.query<{ n: number }>("select count(*)::int n from auction_winners where auction_id=$1", [A4])).rows[0].n,
    ).toBe(1);
    expect(
      (await c.query<{ n: number }>("select count(*)::int n from public.bids where auction_id=$1", [A4])).rows[0].n,
    ).toBe(1); // only the pre-seeded bid — every racing bid was rejected
    await c.end();
  },
  120000,
);

it(
  "closer never finalises an auction that still has time, even racing live bids",
  async () => {
    await mkAuction(A5, {
      status: "live",
      starts: "now()-interval '1 minute'",
      ends: "now()+interval '1 hour'",
    });
    const amounts = shuffled(5).map((i) => 550000 + i * 5000);
    const rounds = await Promise.all(
      amounts.map((amount, i) =>
        (async () => {
          const [bid, close] = await Promise.all([
            (async () => {
              const c = await connect("authenticated", uid(i + 1));
              try {
                await c.query("select public.place_bid($1,$2)", [A5, amount]);
                return { ok: true };
              } catch (e) {
                return { ok: false, err: (e as Error).message };
              } finally {
                await c.end();
              }
            })(),
            (async () => {
              const c = await connect("service_role");
              try {
                const r = await c.query("select public.close_auction($1) r", [A5]);
                return (r.rows[0].r as { outcome: string }).outcome;
              } finally {
                await c.end();
              }
            })(),
          ]);
          return { amount, bid, close };
        })(),
      ),
    );
    for (const r of rounds) expect(r.close).toBe("not_expired");
    const c = await asSuper();
    const auc = (
      await c.query<{ status: string; bid_count: number; current_highest_bid: number }>(
        "select status,bid_count,current_highest_bid from public.auctions where id=$1",
        [A5],
      )
    ).rows[0];
    const bidRows = (
      await c.query<{ n: number }>("select count(*)::int n from public.bids where auction_id=$1", [A5])
    ).rows[0].n;
    await c.end();
    expect(auc.status).toBe("live");
    expect(auc.bid_count).toBe(bidRows);
    expect(auc.current_highest_bid).toBe(Math.max(...amounts));
    expect(
      (await (async () => {
        const x = await asSuper();
        const r = await x.query<{ n: number }>("select count(*)::int n from auction_winners where auction_id=$1", [A5]);
        await x.end();
        return r;
      })()).rows[0].n,
    ).toBe(0);
  },
  120000,
);

it(
  "parallel process_auctions starts a due scheduled auction exactly once",
  async () => {
    await mkAuction(A6, {
      status: "scheduled",
      starts: "now()-interval '1 minute'",
      ends: "now()+interval '1 hour'",
    });
    const counts = await Promise.all(
      Array.from({ length: 10 }, () =>
        (async () => {
          const c = await connect("anon");
          try {
            const r = await c.query("select public.process_auctions() r");
            return (r.rows[0].r as { started: number }).started;
          } finally {
            await c.end();
          }
        })(),
      ),
    );
    expect(counts.reduce((a, b) => a + b, 0)).toBe(1);
    const c = await asSuper();
    expect(
      (await c.query<{ status: string }>("select status from public.auctions where id=$1", [A6])).rows[0].status,
    ).toBe("live");
    expect(
      (await c.query<{ n: number }>("select count(*)::int n from auction_events where auction_id=$1 and kind='started'", [A6])).rows[0].n,
    ).toBe(1);
    await c.end();
  },
  120000,
);
});
