import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

it(
  "Phase 4 auction lifecycle, admin RPCs, RBAC, privacy views and closer exactly-once",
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

      // ---- honest baseline
      step = 'honest baseline'; //: the seed creates no auctions ----
      expect(
        (await db.query("select id from public.auctions")).rows,
      ).toHaveLength(0);
      expect(
        (await db.query("select id from public.public_auctions")).rows,
      ).toHaveLength(0);

      const admin = "20000000-0000-4000-8000-000000000001",
        b1 = "20000000-0000-4000-8000-000000000002",
        b2 = "20000000-0000-4000-8000-000000000003",
        owner = "20000000-0000-4000-8000-000000000004";
      await db.exec(
        `insert into auth.users(id,email) values('${admin}','admin@fixture.invalid'),('${b1}','b1@fixture.invalid'),('${b2}','b2@fixture.invalid'),('${owner}','owner@fixture.invalid');
 update public.profiles set role='Administrator' where id='${admin}';
 update public.profiles set role='Showroom Owner' where id='${owner}';`,
      );
      const rooms = (
        await db.query<{ id: string }>(
          "select id from public.showrooms order by slug limit 2",
        )
      ).rows;
      const sa = rooms[0].id;
      const vehicles = (
        await db.query<{ id: string; status: string }>(
          "select id, status from public.vehicles order by slug limit 2",
        )
      ).rows;
      const car = vehicles[0].id,
        car2 = vehicles[1].id;
      await db.exec(
        `insert into public.showroom_members(showroom_id,profile_id,member_role,active) values('${sa}','${owner}','owner',true);
 update public.vehicles set showroom_id='${sa}' where id='${car}';`,
      );
      const login = async (id: string) =>
        db.exec(
          `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${id}',false);select set_config('request.jwt.claim.role','authenticated',false);`,
        );
      const asAnon = async () =>
        db.exec(
          `reset role;set role anon;select set_config('request.jwt.claim.sub','',false);`,
        );
      const asSuper = () => db.exec(`reset role;select set_config('request.jwt.claim.sub','',false);`);

      const rpcJson = async <T>(sql: string, params: unknown[] = []): Promise<T> => {
        const raw = (await db.query<{ r: string | T }>(sql, params)).rows[0].r;
        return (typeof raw === "string" ? JSON.parse(raw) : raw) as T;
      };
      const create = async (
        vehicle: string,
        starting: number,
        reserve: number | null,
        inc: number,
        startsIn: string,
        endsIn: string,
      ) =>
        db.query<{ id: string }>(
          "select public.admin_create_auction($1,$2,$3,$4,now()+$5::interval,now()+$6::interval) as id",
          [vehicle, starting, reserve, inc, startsIn, endsIn],
        );

      // ---- admin RPC guard rails
      step = 'admin RPC guard rails'; // ----
      await login(b1);
      await expect(create(car, 500000, null, 5000, "-1 minute", "1 day")).rejects.toThrow(
        "forbidden",
      );
      await login(admin);
      await expect(create(car, 0, null, 5000, "-1 minute", "1 day")).rejects.toThrow(
        "invalid starting price",
      );
      await expect(create(car, 500000, 400000, 5000, "-1 minute", "1 day")).rejects.toThrow(
        "reserve must be at least",
      );
      await expect(create(car, 500000, null, 5000, "1 day", "1 hour")).rejects.toThrow(
        "invalid schedule",
      );
      await expect(
        create(car, 500000, null, 5000, "-2 days", "-1 day"),
      ).rejects.toThrow("end time must be in the future");
      await expect(
        create("30000000-0000-4000-8000-000000000099", 500000, null, 5000, "-1 minute", "1 day"),
      ).rejects.toThrow("vehicle not found");
      await asSuper();
      await db.exec(`update public.vehicles set status='archived' where id='${car2}'`);
      await login(admin);
      await expect(create(car2, 500000, null, 5000, "-1 minute", "1 day")).rejects.toThrow(
        "vehicle unavailable",
      );
      await asSuper();
      await db.exec(`update public.vehicles set status='published' where id='${car2}'`);

      // ---- create a real auction
      step = 'create a real auction'; // (reserve stays admin-private) ----
      await login(admin);
      const a1 = (
        await create(car, 500000, 700000, 5000, "1 hour", "1 day")
      ).rows[0].id;
      expect(
        (
          await db.query<{ status: string }>("select status from public.auctions where id=$1", [
            a1,
          ])
        ).rows[0].status,
      ).toBe("scheduled");
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from audit_logs where action='auction_created' and target_id=$1",
            [a1],
          )
        ).rows[0].n,
      ).toBe(1);

      // ---- closer: due-start
      step = 'closer: due-start'; // flips scheduled -> live (works as anon) ----
      await asAnon();
      expect((await rpcJson<{ started: number }>("select public.process_auctions() r")).started).toBe(0);
      await asSuper();
      await db.exec(`update public.auctions set starts_at=now()-interval '1 minute' where id='${a1}'`);
      await asAnon();
      expect((await rpcJson<{ started: number }>("select public.process_auctions() r")).started).toBe(1);
      await asSuper();
      expect(
        (
          await db.query<{ status: string }>("select status from public.auctions where id=$1", [a1])
        ).rows[0].status,
      ).toBe("live");
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from auction_events where auction_id=$1 and kind='started'",
            [a1],
          )
        ).rows[0].n,
      ).toBe(1);

      // ending_soon within 15 minutes, resumed after an anti-snipe push-out
      await db.exec(`update public.auctions set ends_at=now()+interval '5 minutes' where id='${a1}'`);
      await asAnon();
      await db.query("select public.process_auctions()");
      await asSuper();
      expect(
        (
          await db.query<{ status: string }>("select status from public.auctions where id=$1", [a1])
        ).rows[0].status,
      ).toBe("ending_soon");
      await db.exec(`update public.auctions set ends_at=now()+interval '30 minutes' where id='${a1}'`);
      await asAnon();
      expect((await rpcJson<{ resumed_live: number }>("select public.process_auctions() r")).resumed_live).toBe(1);
      await asSuper();
      expect(
        (
          await db.query<{ status: string }>("select status from public.auctions where id=$1", [a1])
        ).rows[0].status,
      ).toBe("live");

      // ---- bidding: authentication
      step = 'bidding: authentication'; //, minimums, RBAC ----
      await asAnon();
      await expect(
        db.query("select public.place_bid($1,$2)", [a1, 500000]),
      ).rejects.toThrow(); // no EXECUTE for anon
      await db.exec(`reset role;set role authenticated;`); // authenticated but no JWT subject
      await expect(db.query("select public.place_bid($1,$2)", [a1, 500000])).rejects.toThrow(
        "not authenticated",
      );
      await login(admin);
      await expect(db.query("select public.place_bid($1,$2)", [a1, 500000])).rejects.toThrow(
        "platform operators cannot bid",
      );
      await login(owner); // active seller-side member
      await expect(db.query("select public.place_bid($1,$2)", [a1, 500000])).rejects.toThrow(
        "cannot bid on your own showroom vehicle",
      );
      await login(b1);
      await expect(db.query("select public.place_bid($1,$2)", [a1, 0])).rejects.toThrow(
        "invalid bid amount",
      );
      const first = await rpcJson<{ highest_bid: number; bid_count: number; extended: boolean }>(
        "select public.place_bid($1,$2) r",
        [a1, 500000],
      );
      expect(first.highest_bid).toBe(500000);
      expect(first.bid_count).toBe(1);
      expect(first.extended).toBe(false);
      await login(b2);
      await expect(db.query("select public.place_bid($1,$2)", [a1, 500000])).rejects.toThrow(
        "bid must be at least 505000",
      );
      await db.query("select public.place_bid($1,$2)", [a1, 505000]);
      await asSuper();
      const highest = (
        await db.query<{ current_highest_bid: number; current_highest_bidder: string; bid_count: number }>(
          "select current_highest_bid,current_highest_bidder,bid_count from public.auctions where id=$1",
          [a1],
        )
      ).rows[0];
      expect(highest.current_highest_bid).toBe(505000);
      expect(highest.current_highest_bidder).toBe(b2);
      expect(highest.bid_count).toBe(2);

      // base-table bid reads: a bidder sees only their own rows
      await login(b1);
      expect(
        (await db.query("select id from public.bids")).rows,
      ).toHaveLength(1);
      expect(
        (await db.query("select id from public.auctions")).rows,
      ).toHaveLength(0); // non-seller, non-admin: RLS hides the base table
      await login(owner);
      expect(
        (
          await db.query<{ reserve_price: number }>(
            "select reserve_price from public.auctions where id=$1",
            [a1],
          )
        ).rows[0].reserve_price,
      ).toBe(700000); // the seller set it — sellers may read it

      // suspended accounts cannot bid
      await asSuper();
      await db.exec(`update public.profiles set suspended=true where id='${b2}'`);
      await login(b2);
      await expect(db.query("select public.place_bid($1,$2)", [a1, 510000])).rejects.toThrow(
        "account suspended",
      );
      await asSuper();
      await db.exec(`update public.profiles set suspended=false where id='${b2}'`);

      // ---- anti-sniping
      step = 'anti-sniping'; //: 30s window extends by 60s, status flips correctly ----
      await asSuper();
      await db.exec(
        `update public.auctions set ends_at=now()+interval '25 seconds', status='live' where id='${a1}'`,
      );
      const beforeEnd = (
        await db.query<{ ends_at: string }>("select ends_at from public.auctions where id=$1", [a1])
      ).rows[0].ends_at;
      await login(b1);
      const snipe = await rpcJson<{ extended: boolean; status: string }>(
        "select public.place_bid($1,$2) r",
        [a1, 510000],
      );
      expect(snipe.extended).toBe(true);
      expect(snipe.status).toBe("ending_soon");
      await asSuper();
      const afterEnd = (
        await db.query<{ ends_at: string; status: string }>(
          "select ends_at,status from public.auctions where id=$1",
          [a1],
        )
      ).rows[0];
      expect(new Date(afterEnd.ends_at).getTime()).toBe(
        new Date(beforeEnd).getTime() + 60000,
      );
      expect(afterEnd.status).toBe("ending_soon");
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from auction_events where auction_id=$1 and kind='extension'",
            [a1],
          )
        ).rows[0].n,
      ).toBe(1);
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from auction_updates where auction_id=$1 and kind='extension'",
            [a1],
          )
        ).rows[0].n,
      ).toBe(1);

      // ---- public privacy surface
      step = 'public privacy surface'; //: views leak nothing private ----
      await asAnon();
      for (const col of [
        "reserve_price",
        "current_highest_bidder",
        "created_by",
        "showroom_id",
      ]) {
        await expect(
          db.query(`select ${col} from public.public_auctions`),
        ).rejects.toThrow();
      }
      await expect(db.query("select bidder_id from public.public_bids")).rejects.toThrow();
      await expect(db.query("select winner_id from public.public_auction_winners")).rejects.toThrow();
      await expect(db.query("select reserve_met from public.public_auction_winners")).rejects.toThrow();
      await expect(db.query("select actor_id from public.public_auction_events")).rejects.toThrow();
      for (const t of ["auctions", "bids", "auction_events", "auction_winners", "auction_updates"]) {
        if (t === "auction_updates") {
          expect(
            (await db.query("select id from public.auction_updates")).rows.length,
          ).toBeGreaterThan(0); // readable feed
          await expect(db.query("insert into public.auction_updates(auction_id,kind) values($1,'bid')", [a1])).rejects.toThrow();
        } else {
          await expect(db.query(`select * from public.${t}`)).rejects.toThrow();
        }
      }
      const pubAuctions = (
        await db.query<{ id: string; current_highest_bid: number }>(
          "select id,current_highest_bid from public.public_auctions where id=$1",
          [a1],
        )
      ).rows;
      expect(pubAuctions).toHaveLength(1);
      expect(pubAuctions[0].current_highest_bid).toBe(510000);
      const pubBids = (
        await db.query<{ amount: number; own_bidder_id: string | null }>(
          "select amount,own_bidder_id from public.public_bids where auction_id=$1 order by amount",
          [a1],
        )
      ).rows;
      expect(pubBids.map((b) => b.amount)).toEqual([500000, 505000, 510000]);
      expect(pubBids.every((b) => b.own_bidder_id === null)).toBe(true);
      const pubTables = (
        await db.query<{ tablename: string }>(
          "select tablename from pg_publication_tables where pubname='supabase_realtime'",
        )
      ).rows.map((r) => r.tablename);
      expect(pubTables).toContain("auction_updates");
      expect(pubTables).not.toContain("auctions");
      expect(pubTables).not.toContain("bids");
      expect(pubTables).not.toContain("auction_events");

      // a viewer's own bid is identifiable to them, nobody else's
      await login(b1);
      const ownRows = (
        await db.query<{ amount: number; own_bidder_id: string | null }>(
          "select amount,own_bidder_id from public.public_bids where auction_id=$1 order by amount",
          [a1],
        )
      ).rows;
      expect(ownRows.find((r) => r.amount === 500000)?.own_bidder_id).toBe(b1);
      expect(ownRows.find((r) => r.amount === 505000)?.own_bidder_id).toBeNull();

      // ---- creator self-bid block
      step = 'creator self-bid block'; // (superuser-injected creator) ----
      await asSuper();
      await db.exec(
        `insert into public.auctions(id,vehicle_id,showroom_id,status,starting_price,min_increment,starts_at,ends_at,created_by)
         values('40000000-0000-4000-8000-000000000001','${car}',null,'live',100000,5000,now()-interval '1 minute',now()+interval '1 hour','${b1}');`,
      );
      await login(b1);
      await expect(
        db.query("select public.place_bid($1,$2)", ["40000000-0000-4000-8000-000000000001", 100000]),
      ).rejects.toThrow("cannot bid on your own auction");
      await asSuper();
      await db.exec(`delete from public.auctions where id='40000000-0000-4000-8000-000000000001'`);

      // ---- expired close
      step = 'expired close'; //: reserve NOT met -> ended, no winner, no vehicle change ----
      await asSuper();
      await db.exec(
        `update public.auctions set ends_at=now()-interval '1 second' where id='${a1}'`,
      );
      await db.exec(`reset role;set role service_role;`);
      const close1 = await rpcJson<{ outcome: string }>("select public.close_auction($1) r", [a1]);
      expect(close1.outcome).toBe("ended");
      const close2 = await rpcJson<{ outcome: string }>("select public.close_auction($1) r", [a1]);
      expect(close2.outcome).toBe("already_closed");
      await asSuper();
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from auction_winners where auction_id=$1",
            [a1],
          )
        ).rows[0].n,
      ).toBe(0);
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from audit_logs where action='auction_closed' and target_id=$1",
            [a1],
          )
        ).rows[0].n,
      ).toBe(1);
      expect(
        (
          await db.query<{ status: string }>("select status from public.vehicles where id=$1", [car])
        ).rows[0].status,
      ).toBe("published");
      await asAnon();
      expect((await rpcJson<{ closed: number }>("select public.process_auctions() r")).closed).toBe(0); // already terminal — idempotent

      // ---- sold path
      step = 'sold path'; //: reserve met -> winner exactly once, vehicle sold ----
      await login(admin);
      const a4 = (
        await create(car, 400000, 400000, 5000, "-1 minute", "1 hour")
      ).rows[0].id;
      await asAnon();
      await db.query("select public.process_auctions()");
      await login(b1);
      await db.query("select public.place_bid($1,$2)", [a4, 400000]);
      await asSuper();
      await db.exec(`update public.auctions set ends_at=now()-interval '1 second' where id='${a4}'`);
      await asAnon();
      expect((await rpcJson<{ closed: number }>("select public.process_auctions() r")).closed).toBe(1);
      expect((await rpcJson<{ closed: number }>("select public.process_auctions() r")).closed).toBe(0);
      await asSuper();
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from auction_winners where auction_id=$1",
            [a4],
          )
        ).rows[0].n,
      ).toBe(1);
      expect(
        (
          await db.query<{ status: string }>("select status from public.vehicles where id=$1", [car])
        ).rows[0].status,
      ).toBe("sold");
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from notifications where profile_id=$1 and kind='auction_won'",
            [b1],
          )
        ).rows[0].n,
      ).toBe(1);
      await asAnon();
      const winView = (
        await db.query<{ winning_bid: number }>(
          "select winning_bid from public.public_auction_winners where auction_id=$1",
          [a4],
        )
      ).rows;
      expect(winView).toHaveLength(1);
      expect(winView[0].winning_bid).toBe(400000);

      // ---- reschedule + cancel
      step = 'reschedule + cancel'; // with audit ----
      await login(admin);
      const a3 = (
        await create(car2, 300000, null, 5000, "1 hour", "2 days")
      ).rows[0].id;
      await db.query("select public.admin_reschedule_auction($1,now()+'2 hours'::interval,now()+'3 days'::interval)", [
        a3,
      ]);
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from audit_logs where action='auction_rescheduled' and target_id=$1",
            [a3],
          )
        ).rows[0].n,
      ).toBe(1);
      await asSuper();
      await db.exec(`update public.auctions set status='live' where id='${a3}'`);
      await login(admin);
      await expect(
        db.query("select public.admin_reschedule_auction($1,now()+'2 hours'::interval,now()+'3 days'::interval)", [a3]),
      ).rejects.toThrow("only unsold");
      await db.query("select public.admin_cancel_auction($1)", [a3]);
      expect(
        (
          await db.query<{ status: string }>("select status from public.auctions where id=$1", [a3])
        ).rows[0].status,
      ).toBe("cancelled");
      await expect(db.query("select public.admin_cancel_auction($1)", [a3])).rejects.toThrow(
        "already finished",
      );
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from audit_logs where action='auction_cancelled' and target_id=$1",
            [a3],
          )
        ).rows[0].n,
      ).toBe(1);
      await asAnon();
      expect(
        (
          await db.query("select id from public.public_auctions where id=$1", [a3])
        ).rows,
      ).toHaveLength(0); // cancelled auctions never surface publicly

      // ---- realtime feed pruning
      step = 'realtime feed pruning'; // by the closer ----
      await asSuper();
      await db.exec(
        `insert into public.auction_updates(auction_id,kind,status,created_at) values('${a1}','status','ended',now()-interval '8 days');`,
      );
      await asAnon();
      await db.query("select public.process_auctions()");
      await asSuper();
      expect(
        (
          await db.query<{ n: number }>(
            "select count(*)::int n from auction_updates where created_at < now()-interval '7 days'",
          )
        ).rows[0].n,
      ).toBe(0);

      // ---- admin KPI reads
      step = 'admin KPI reads'; // work; revoked sellers lose base-table reads ----
      await asSuper();
      await db.exec(
        `update public.showroom_members set active=false where showroom_id='${sa}' and profile_id='${owner}';`,
      );
      await login(owner);
      expect((await db.query("select id from public.auctions")).rows).toHaveLength(0);
      await login(admin);
      expect(
        (await db.query("select id from public.auctions")).rows.length,
      ).toBeGreaterThan(0);
      expect(
        (
          await db.query<{ reserve_price: number | null }>(
            "select reserve_price from public.auctions where id=$1",
            [a1],
          )
        ).rows[0].reserve_price,
      ).toBe(700000);
    } catch (e) {
      console.error("FAILED AT STEP:", step, e);
      throw e;
    } finally {
      await db.close();
    }
  },
  120000,
);
