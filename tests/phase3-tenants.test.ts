import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
it("Phase 3 invitation claims, staff/owner RBAC, RLS and cross-tenant isolation", async () => {
  const db = new PGlite();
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
    ]) {
      await db.exec(
        fs
          .readFileSync(`supabase/migrations/${name}.sql`, "utf8")
          .replace('create extension if not exists "pgcrypto";', ""),
      );
    }
    await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));

    expect(
      (await db.query("select * from public.showroom_members")).rows,
    ).toHaveLength(0);
    expect(
      (await db.query("select * from public.showroom_invitations")).rows,
    ).toHaveLength(0);
    const admin = "10000000-0000-4000-8000-000000000001",
      a = "10000000-0000-4000-8000-000000000002",
      b = "10000000-0000-4000-8000-000000000003",
      staff = "10000000-0000-4000-8000-000000000004";
    await db.exec(
      `insert into auth.users(id,email) values('${admin}','admin@fixture.invalid'),('${a}','a@fixture.invalid'),('${b}','b@fixture.invalid'),('${staff}','staff@fixture.invalid');update public.profiles set role='Administrator' where id='${admin}';`,
    );
    const rooms = (
      await db.query<{ id: string }>(
        "select id from public.showrooms order by slug limit 2",
      )
    ).rows;
    const sa = rooms[0].id,
      sb = rooms[1].id;
    const login = async (id: string) =>
      db.exec(
        `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${id}',false);select set_config('request.jwt.claim.role','authenticated',false);`,
      );
    await login(admin);
    const invite = async (s: string, u: string, role = "owner") =>
      (
        await db.query<{ id: string }>(
          "select public.admin_invite_showroom($1,$2,$3) id",
          [s, u, role],
        )
      ).rows[0].id;
    const ia = await invite(sa, a),
      ib = await invite(sb, b),
      is = await invite(sa, staff, "staff");
    const expired = await invite(sb, staff, "staff");
    await db.exec(
      `reset role;update public.showroom_invitations set expires_at=now()-interval '1 day' where id='${expired}';`,
    );
    await login(staff);
    await expect(
      db.query("select public.accept_showroom_invitation($1)", [expired]),
    ).rejects.toThrow("unavailable");
    await login(admin);
    await db.query("select public.admin_revoke_showroom_access($1,$2)", [
      expired,
      true,
    ]);

    await login(b);
    await expect(
      db.query("select public.accept_showroom_invitation($1)", [ia]),
    ).rejects.toThrow("unavailable");
    await db.query("select public.accept_showroom_invitation($1)", [ib]);
    await login(a);
    await db.query("select public.accept_showroom_invitation($1)", [ia]);
    await expect(
      db.query("select public.accept_showroom_invitation($1)", [ia]),
    ).rejects.toThrow("unavailable");
    await expect(
      db.query("select public.admin_invite_showroom($1,$2,$3)", [
        sb,
        a,
        "owner",
      ]),
    ).rejects.toThrow("forbidden");
    await expect(
      db.query(
        "insert into public.showroom_members(showroom_id,profile_id) values($1,$2)",
        [sb, a],
      ),
    ).rejects.toThrow();
    expect(
      (await db.query("select id from public.showrooms")).rows,
    ).toHaveLength(1);
    expect(
      (await db.query("select id from public.showrooms where id=$1", [sb]))
        .rows,
    ).toHaveLength(0);
    await expect(db.exec('truncate public.showroom_members cascade')).rejects.toThrow();
  const content = {
      slug: "local-tenant-a",
      make: "Toyota",
      model: "Test",
      year: 2000,
      status: "published",
    };
    const save = async (
      s: string,
      id: string | null,
      version: string | null,
      data: unknown,
    ) =>
      db.query<{ id: string }>(
        "select public.portal_save_vehicle($1,$2,$3,$4) id",
        [s, id, version, JSON.stringify(data)],
      );
    const vehicle = (await save(sa, null, null, content)).rows[0].id;
    await expect(
      save(sb, null, null, { ...content, slug: "forged-tenant" }),
    ).rejects.toThrow("forbidden");
    await expect(
      save(sa, null, null, { ...content, showroom_id: sb }),
    ).rejects.toThrow("immutable");
    await expect(
      db.query("update public.vehicles set showroom_id=$1 where id=$2", [
        sb,
        vehicle,
      ]),
    ).rejects.toThrow();
    const av = (
      await db.query<{ v: string }>(
        "select updated_at::text v from public.vehicles where id=$1",
        [vehicle],
      )
    ).rows[0].v;
    await expect(
      save(sa, vehicle, "2000-01-01", { status: "draft" }),
    ).rejects.toThrow("conflict");
    await login(b);
    expect(
      (await db.query("select id from public.vehicles where id=$1", [vehicle]))
        .rows,
    ).toHaveLength(0);
    expect(
      (
        await db.query("select id from public.public_vehicles where id=$1", [
          vehicle,
        ])
      ).rows,
    ).toHaveLength(1);
    await expect(save(sb, vehicle, av, { status: "archived" })).rejects.toThrow(
      "record missing",
    );
    await db.exec(
      `reset role;insert into public.inquiries(kind,vehicle_id,buyer_name,buyer_phone,message) values('vehicle','${vehicle}','Local buyer','8801700000000','Fixture only');`,
    );
    await login(a);
    const inquiry = (
      await db.query<{ id: string; v: string }>(
        "select id,updated_at::text v from public.inquiries",
      )
    ).rows[0];
    expect(inquiry).toBeTruthy();
    await db.query("select public.portal_inquiry_status($1,$2,$3)", [
      inquiry.id,
      "contacted",
      inquiry.v,
    ]);
    await login(b);
    expect(
      (await db.query("select id from public.inquiries")).rows,
    ).toHaveLength(0);
    await expect(
      db.query("select public.portal_inquiry_status($1,$2,$3)", [
        inquiry.id,
        "closed",
        inquiry.v,
      ]),
    ).rejects.toThrow();
    await login(staff);
    await db.query("select public.accept_showroom_invitation($1)", [is]);
    const profile = (
      await db.query<{ v: string }>(
        "select updated_at::text v from public.showrooms where id=$1",
        [sa],
      )
    ).rows[0];
    await expect(
      db.query("select public.portal_save_profile($1,$2,$3)", [
        sa,
        profile.v,
        JSON.stringify({ name: "Private edit" }),
      ]),
    ).rejects.toThrow("owner required");
    await save(sa, vehicle, av, { status: "draft" });
    await login(a);
    await db.query("select public.portal_save_profile($1,$2,$3)", [
      sa,
      profile.v,
      JSON.stringify({
        name: "Local showroom",
        phone: "local-private-contact",
        address: "Local private street",
        hours: "Not stated",
      }),
    ]);
    const publicRoom = (
      await db.query<Record<string, unknown>>(
        "select * from public.public_showrooms where slug=(select slug from public.showrooms where id=$1)",
        [sa],
      )
    ).rows[0];
    for (const key of ["phone", "address", "source"])
      expect(publicRoom).not.toHaveProperty(key);
    // Inquiry snapshot does not move with later vehicle ownership transfer.
    await db.exec(
      `reset role;update public.vehicles set showroom_id='${sb}' where id='${vehicle}';`,
    );
    await login(b);
    expect(
      (await db.query("select id from public.inquiries")).rows,
    ).toHaveLength(0);
    await login(a);
    expect(
      (await db.query("select id from public.inquiries")).rows,
    ).toHaveLength(1);
    // Revoking membership removes access immediately, including previously saved IDs.
    await login(admin);
    const member = (
      await db.query<{ id: string }>(
        "select id from public.showroom_members where profile_id=$1",
        [a],
      )
    ).rows[0].id;
    await db.query("select public.admin_revoke_showroom_access($1,$2)", [
      member,
      false,
    ]);
    await login(a);
    expect(
      (await db.query("select id from public.vehicles where id=$1", [vehicle]))
        .rows,
    ).toHaveLength(0);
    await expect(
      save(sa, vehicle, av, { status: "published" }),
    ).rejects.toThrow("forbidden");
    // Suspending a showroom disables tenant access and removes its public vehicles.
    await db.exec(`reset role;select set_config('request.jwt.claim.sub','',false);update public.vehicles set status='published' where id='${vehicle}';update public.showrooms set status='suspended' where id='${sb}';`);
    await login(b);
    expect((await db.query('select id from public.showrooms')).rows).toHaveLength(0);
    expect((await db.query('select id from public.public_vehicles where id=$1',[vehicle])).rows).toHaveLength(0);
    // Suspended profiles cannot accept or access any tenant.
    await db.exec(
      `reset role;select set_config('request.jwt.claim.sub','',false);update public.profiles set suspended=true where id='${staff}';`,
    );
    await login(staff);
    expect(
      (await db.query("select id from public.showrooms")).rows,
    ).toHaveLength(0);
    await db.exec("reset role;");
    const audit = (
      await db.query<{ n: number }>(
        "select count(*)::int n from public.audit_logs where target_type in ('showroom_members','showroom_invitations','inquiries')",
      )
    ).rows[0].n;
    expect(audit).toBeGreaterThan(6);
    await db.exec("set role anon;");
    await expect(
      db.query("select * from public.showroom_invitations"),
    ).rejects.toThrow();
    await expect(
      db.query("select public.accept_showroom_invitation($1)", [ia]),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 30000);
