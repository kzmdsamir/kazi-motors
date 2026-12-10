import { it,expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
it('applies all migrations and enforces safe views, RLS, audit and seed reruns in isolated Postgres',async()=>{
 const db=new PGlite();
 try {
 await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;
 create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
 alter default privileges in schema public grant all on tables to anon,authenticated;
 alter default privileges in schema public grant execute on functions to anon,authenticated;
 create publication supabase_realtime;`);
 for(const file of ['0001_init.sql','0002_auctions.sql','0003_rls.sql','0004_backend_foundations.sql']) {
  const sql=fs.readFileSync(`supabase/migrations/${file}`,'utf8').replace('create extension if not exists "pgcrypto";','');
  await db.exec(sql);
 }
 const seed=fs.readFileSync('supabase/seed.sql','utf8');await db.exec(seed);await db.exec(seed);
 expect((await db.query<{count:number}>(`select count(*)::int count from public.showrooms`)).rows[0].count).toBe(140);
 expect((await db.query<{count:number}>(`select count(*)::int count from public.vehicle_images`)).rows[0].count).toBe(9);
 expect((await db.query<{count:number}>(`select count(*)::int count from public.parts`)).rows[0].count).toBe(32);
 expect((await db.query<{count:number}>(`select count(*)::int count from public.part_fitments`)).rows[0].count).toBe(128);
 const columns=(await db.query<{column_name:string}>(`select column_name from information_schema.columns where table_name='public_vehicles'`)).rows.map(r=>r.column_name);
 for(const key of ['reg_no','owner_id','source_spreadsheet_id'])expect(columns).not.toContain(key);
 await db.exec(`set role anon`);
 expect((await db.query('select * from public.public_vehicles')).rows).toHaveLength(2);
 expect((await db.query('select * from public.public_showrooms')).rows).toHaveLength(140);
 await expect(db.query('select * from public.vehicles')).rejects.toThrow();
 await expect(db.query('select * from public.showrooms')).rejects.toThrow();
 await expect(db.query(`update public.public_showrooms set name='tampered'`)).rejects.toThrow();
 await expect(db.query(`update public.public_vehicles set asking_price=1`)).rejects.toThrow();
 await expect(db.query(`select public.close_auction(gen_random_uuid())`)).rejects.toThrow();
 await db.exec('reset role');
 expect((await db.query('select * from public.audit_logs')).rows.length).toBeGreaterThan(0);
 // Model default Supabase grants too: restrictive RLS must still deny buyers.
 await db.exec(`grant select,insert,update,delete on all tables in schema public to authenticated;
 insert into auth.users(id,email) values('10000000-0000-4000-8000-000000000001','fixture@example.invalid');
 set role authenticated;select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);`);
 await expect(db.query(`insert into public.vehicles(slug,make,model,year,owner_id,status) values('forged','Toyota','Test',2000,'10000000-0000-4000-8000-000000000001','published')`)).rejects.toThrow();
 await expect(db.query(`insert into public.profiles(id,role) values(gen_random_uuid(),'Super Administrator')`)).rejects.toThrow();
 await expect(db.query(`update public.profiles set role='Super Administrator' where id=auth.uid()`)).rejects.toThrow();
 await expect(db.query(`update public.public_vehicles set asking_price=1`)).rejects.toThrow();
 await db.exec(`reset role;select set_config('request.jwt.claim.sub','',false);update public.profiles set role='Administrator',suspended=true where id='10000000-0000-4000-8000-000000000001';set role authenticated;select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);`);
 expect((await db.query<{ok:boolean}>('select public.is_admin() ok')).rows[0].ok).toBe(false);
 await expect(db.query(`insert into public.parts(id,category,en,bn) values('forged','engine','Fixture','Fixture')`)).rejects.toThrow();
 } finally {await db.close();}
});
