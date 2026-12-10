-- Phase 1. OWNER REVIEW ONLY: do not apply automatically.
-- Additive schema; privilege/policy hardening intentionally restricts legacy writes.
-- No production rows deleted; old migrations remain immutable.
begin;

alter table public.showrooms add column image text;
alter table public.showrooms add column image_alt text;
alter table public.showrooms add column logo text;
alter table public.showrooms add column logo_alt text;

-- Remove legacy broad/public grants; dedicated owner-executed security-barrier
-- views below expose explicit safe columns and explicit publication predicates.
revoke all on public.showrooms, public.vehicles, public.vehicle_images,
  public.auctions, public.bids, public.auction_events, public.auction_winners from public, anon;
drop policy if exists "showrooms public read" on public.showrooms;
drop policy if exists "vehicles public read" on public.vehicles;
drop policy if exists "vehicle_images public read" on public.vehicle_images;
drop policy if exists "auctions public read" on public.auctions;
drop policy if exists "bids public read" on public.bids;
drop policy if exists "auction_events public read" on public.auction_events;
drop policy if exists "auction_winners public read" on public.auction_winners;

-- Helpers uniformly deny suspended/missing profiles.
create or replace function public.current_role() returns public.app_role
language sql stable security definer set search_path = public as $$
 select role from public.profiles where id=auth.uid() and not suspended
$$;
create or replace function public.has_role(r public.app_role) returns boolean
language sql stable security definer set search_path = public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role=r and not suspended)
$$;
create or replace function public.has_any_role(r public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role=any(r) and not suspended)
$$;
create or replace function public.is_showroom_member(p_showroom_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
 select exists(select 1 from public.showroom_members m join public.profiles p on p.id=m.profile_id
 where m.showroom_id=p_showroom_id and p.id=auth.uid() and not p.suspended)
$$;
create or replace function public.is_showroom_owner(p_showroom_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
 select exists(select 1 from public.showroom_members m join public.profiles p on p.id=m.profile_id
 where m.showroom_id=p_showroom_id and p.id=auth.uid() and not p.suspended and m.member_role='owner')
$$;
-- Profiles are created only by the existing auth trigger. No self-role insert,
-- self-unsuspend, arbitrary role updates or membership escalation.
drop policy if exists "profiles insert own" on public.profiles;
drop policy if exists "profiles own update (not role)" on public.profiles;
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update(display_name, avatar_url) on public.profiles to authenticated;
create policy "profiles safe own update" on public.profiles for update to authenticated
 using(id=auth.uid() and not suspended) with check(id=auth.uid() and not suspended);

create function public.guard_profile_security() returns trigger language plpgsql
security definer set search_path=public as $$
begin
 if (new.role is distinct from old.role or new.suspended is distinct from old.suspended)
 and auth.uid() is not null and not public.has_role('Super Administrator') then
 raise exception 'profile security changes forbidden'; end if;
 return new;
end $$;
revoke all on function public.guard_profile_security() from public,anon,authenticated;
create trigger profile_security_guard before update on public.profiles
 for each row execute function public.guard_profile_security();

-- Phase 1 is admin-write-only; tenant authoring is deliberately deferred to 0006.
-- Restrictive policies intersect every existing permissive policy.
create policy "vehicles admin write gate" on public.vehicles as restrictive for all to authenticated
 using(public.is_admin()) with check(public.is_admin());
create policy "showrooms admin write gate" on public.showrooms as restrictive for all to authenticated
 using(public.is_admin()) with check(public.is_admin());
create policy "members admin gate" on public.showroom_members as restrictive for all to authenticated
 using(public.is_admin()) with check(public.is_admin());
create policy "images admin gate" on public.vehicle_images as restrictive for all to authenticated
 using(public.is_admin()) with check(public.is_admin());
create policy "auctions admin gate" on public.auctions as restrictive for all to authenticated
 using(public.is_admin()) with check(public.is_admin());
-- Disable unfinished engine for clients until Phase 4 tests pass.
revoke execute on function public.place_bid(uuid,integer) from public, anon, authenticated;
revoke execute on function public.close_auction(uuid) from public, anon, authenticated;
grant execute on function public.close_auction(uuid) to service_role;

create view public.public_showrooms with (security_barrier=true) as
 select slug,name,sector,type,rating_value,rating_count,hours,source,image,image_alt,logo,logo_alt
 from public.showrooms where status in ('listed','verified') offset 0;
create view public.public_vehicles with (security_barrier=true) as
 select id,external_id,slug,make,model,year,reg_year,colour,asking_price,mileage_km,
 engine_cc,fuel,fuel_detail,papers,tax_token_expired,fitness_valid_to,condition,
 transmission,body_type,location,highlights,listed_date
 from public.vehicles where status='published' offset 0;
create view public.public_vehicle_images with (security_barrier=true) as
 select i.vehicle_id,i.storage_path,i.view,i.category,i.sort_order,i.width,i.height
 from public.vehicle_images i join public.vehicles v on v.id=i.vehicle_id
 where v.status='published' and i.category in ('exterior','interior');
revoke all on public.public_showrooms,public.public_vehicles,public.public_vehicle_images from public,anon,authenticated;
grant select on public.public_showrooms,public.public_vehicles,public.public_vehicle_images to anon,authenticated;

create table public.part_categories (
 id text primary key, en text not null, bn text not null
);
create table public.parts (
 id text primary key, category text not null references public.part_categories(id),
 en text not null, bn text not null, active boolean not null default true,
 updated_at timestamptz not null default now()
 -- No price, availability, discount, stock or photo fields by design.
);
create table public.part_fitments (
 part_id text references public.parts(id), model text not null
 check(model in ('Axio','Premio','Allion','Corolla','Noah','Hiace')),
 primary key(part_id,model)
);
alter table public.part_categories enable row level security;
alter table public.parts enable row level security;
alter table public.part_fitments enable row level security;
create policy "categories read" on public.part_categories for select using(true);
create policy "parts read" on public.parts for select using(active or public.is_admin());
create policy "fitments read" on public.part_fitments for select using(exists(
 select 1 from public.parts p where p.id=part_id and (p.active or public.is_admin())));
create policy "categories admin" on public.part_categories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "parts admin" on public.parts for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "fitments admin" on public.part_fitments for all to authenticated using(public.is_admin()) with check(public.is_admin());
grant select on public.part_categories,public.parts,public.part_fitments to anon,authenticated;
grant insert,update,delete on public.part_categories,public.parts,public.part_fitments to authenticated;

-- Trigger guarantees an audit entry in the SAME transaction. No private values
-- or user content copied into metadata; action, target and changed column names only.
create function public.audit_content_write() returns trigger language plpgsql security definer
set search_path=public as $$
declare row_data jsonb; changed jsonb;
begin
 row_data := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 if tg_op='UPDATE' then
  select coalesce(jsonb_agg(key),'[]'::jsonb) into changed from jsonb_each(to_jsonb(new))
  where value is distinct from to_jsonb(old)->key;
 else changed := '[]'::jsonb; end if;
 insert into public.audit_logs(actor_id,actor_role,action,target_type,metadata_diff)
 values(auth.uid(),public.current_role()::text,lower(tg_op),tg_table_name,
 jsonb_build_object('changed_columns',changed,'target_key',coalesce(row_data->>'id',row_data->>'part_id')));
 return case when tg_op='DELETE' then old else new end;
end $$;
revoke all on function public.audit_content_write() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['showrooms','vehicles','vehicle_images','parts','part_categories','part_fitments'] loop
 execute format('create trigger content_audit after insert or update or delete on public.%I for each row execute function public.audit_content_write()',t);
 end loop;
end $$;

-- Reject generic identifier patterns in every newly written public text field.
-- Exact private-name denylist belongs in server-side owner configuration, not SQL.
create function public.validate_public_content() returns trigger language plpgsql
set search_path=public as $$
declare k text; val text; j jsonb := to_jsonb(new);
begin
 foreach k in array array['name','slug','external_id','sector','type','hours','source','image_alt','logo_alt',
 'make','model','colour','fuel','fuel_detail','papers','location','highlights','view','en','bn'] loop
  val := j->>k;
  if val ~* '(01[3-9][0-9]{8}|[A-Z]{2,4}[0-9]{2}-[0-9]{6,8}|Dhaka[ -]*Metro|<(script|iframe)|(?:chassis|engine number|registered owner|floor price)[ ]*[:=])' then
   raise exception 'private content rejected';
  end if;
 end loop;
 return new;
end $$;
revoke all on function public.validate_public_content() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array['showrooms','vehicles','vehicle_images','parts','part_categories'] loop
 execute format('create trigger public_content_guard before insert or update on public.%I for each row execute function public.validate_public_content()',t);
 end loop;
end $$;

-- Storage uploads/deletes also produce transactional audit events, including
-- compensating cleanup of newly uploaded objects after a failed row attachment.
create trigger kz_storage_insert_audit after insert on storage.objects
 for each row when(new.bucket_id in ('vehicle-images','showroom-images','part-images'))
 execute function public.audit_content_write();
create trigger kz_storage_update_audit after update on storage.objects
 for each row when(new.bucket_id in ('vehicle-images','showroom-images','part-images'))
 execute function public.audit_content_write();
create trigger kz_storage_delete_audit after delete on storage.objects
 for each row when(old.bucket_id in ('vehicle-images','showroom-images','part-images'))
 execute function public.audit_content_write();

-- Unique path prevents duplicate image seed rows without deleting existing rows.
-- If duplicates already exist, owner must review them; do NOT auto-delete.
create unique index vehicle_images_path_unique on public.vehicle_images(vehicle_id,storage_path);

-- Real photos only; public access is intentional. Admin must confirm visual
-- privacy review before upload. Parts bucket is reserved, not publicly rendered.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('vehicle-images','vehicle-images',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('showroom-images','showroom-images',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('part-images','part-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy "kz image public read" on storage.objects for select to anon,authenticated
 using(bucket_id in ('vehicle-images','showroom-images','part-images'));
create policy "kz image admin insert" on storage.objects for insert to authenticated
 with check(bucket_id in ('vehicle-images','showroom-images','part-images') and public.is_admin());
create policy "kz image admin update" on storage.objects for update to authenticated
 using(bucket_id in ('vehicle-images','showroom-images','part-images') and public.is_admin())
 with check(bucket_id in ('vehicle-images','showroom-images','part-images') and public.is_admin());
create policy "kz image admin delete" on storage.objects for delete to authenticated
 using(bucket_id in ('vehicle-images','showroom-images','part-images') and public.is_admin());

create function public.admin_attach_image(p_kind text,p_target uuid,p_path text,p_alt text)
returns void language plpgsql security definer set search_path=public as $$
declare bucket text; image_url text;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 if p_kind is null or p_kind not in ('vehicle','showroom') or p_alt is null or length(trim(p_alt)) not between 1 and 180
 or p_path is null or p_path not like p_target::text || '/%' or p_path !~ ('^' || p_target::text || '/[0-9a-f-]{36}\.webp$')
 or p_alt ~* '(01[3-9][0-9]{8}|[A-Z]{2,4}[0-9]{2}-[0-9]{6,8}|Dhaka[ -]*Metro)' then
 raise exception 'invalid image metadata'; end if;
 bucket := case when p_kind='vehicle' then 'vehicle-images' else 'showroom-images' end;
 if not exists(select 1 from storage.objects where bucket_id=bucket and name=p_path) then raise exception 'image missing'; end if;
 -- Relative storage paths resolved to the configured Supabase origin in app code.
 image_url := '/storage/v1/object/public/' || bucket || '/' || p_path;
 if p_kind='vehicle' then
  insert into public.vehicle_images(vehicle_id,storage_path,view,category)
  values(p_target,image_url,trim(p_alt),'exterior');
 else
  update public.showrooms set image=image_url,image_alt=trim(p_alt) where id=p_target;
  if not found then raise exception 'showroom missing'; end if;
 end if;
end $$;
revoke all on function public.admin_attach_image(text,uuid,text,text) from public,anon;
grant execute on function public.admin_attach_image(text,uuid,text,text) to authenticated;

-- Real image from the existing sheet-derived JSON; never overrides admin edits.
update public.showrooms set image='https://lh3.googleusercontent.com/gps-cs-s/ANWiy9SV6Zi_FyvY2PIsGVbOhs9tcL6mgy-dsCWvJQLwbf__IFYbykyv6I6EA82wTJKeYQsq6cYjRo2lwlql9Z65nOBkHmwFukj9QMkqvKz_iT_rgx0cI6tKccu51K-_m25_d5OI1JDYTin7bxC5=w1600', image_alt='Syed Trading showroom banner' where slug='syed-trading' and image is null;

-- Exact typed catalogue seed; non-destructive and idempotent.
insert into public.part_categories(id,en,bn) values('engine','Engine','ইঞ্জিন') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('gearbox','Gearbox','গিয়ারবক্স') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('suspension','Suspension','সাসপেনশন') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('steering','Steering','স্টিয়ারিং') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('brakes','Brakes','ব্রেক') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('electrical','Electrical','ইলেকট্রিক্যাল') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('ac','AC & Cooling','এসি ও কুলিং') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('body','Body parts','বডি পার্টস') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('lights','Lights','লাইট') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('hybrid','Hybrid parts','হাইব্রিড পার্টস') on conflict do nothing;
insert into public.part_categories(id,en,bn) values('filters','Filters & service','ফিল্টার ও সার্ভিস') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('eng-1nz','engine','Complete engine — 1NZ-FE 1500cc','সম্পূর্ণ ইঞ্জিন — 1NZ-FE ১৫০০সিসি') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-1nz','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-1nz','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-1nz','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-1nz','Corolla') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('eng-head','engine','Cylinder head block','সিলিন্ডার হেড ব্লক') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-head','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-head','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-head','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('eng-throttle','engine','Throttle body','থ্রটল বডি') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-throttle','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-throttle','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-throttle','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('eng-fuelpump','engine','Fuel pump','ফুয়েল পাম্প') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-fuelpump','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-fuelpump','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-fuelpump','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('eng-fuelpump','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('gb-auto','gearbox','Automatic gearbox / transmission','অটো গিয়ারবক্স / ট্রান্সমিশন') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('gb-auto','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('gb-auto','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('gb-auto','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('gb-auto','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('susp-shock','suspension','Shock absorbers (front & rear)','শক অ্যাবজর্বার (সামনে ও পেছনে)') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-shock','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-shock','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-shock','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-shock','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('susp-arm','suspension','Lower control arm','লোয়ার কন্ট্রোল আর্ম') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-arm','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-arm','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-arm','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-arm','Corolla') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('susp-cv','suspension','CV joint & drive shaft','সিভি জয়েন্ট ও ড্রাইভ শ্যাফট') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-cv','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-cv','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('susp-cv','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('str-rack','steering','Steering rack','স্টিয়ারিং র‍্যাক') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-rack','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-rack','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-rack','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-rack','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('str-motor','steering','Steering motor (EPS)','স্টিয়ারিং মোটর (EPS)') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-motor','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-motor','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('str-motor','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('brk-disc','brakes','Brake discs & pads','ব্রেক ডিস্ক ও প্যাড') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-disc','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-disc','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-disc','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-disc','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-disc','Corolla') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-disc','Hiace') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('brk-booster','brakes','Brake booster','ব্রেক বুস্টার') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-booster','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-booster','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-booster','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-booster','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('brk-abs','brakes','ABS module','এবিএস মডিউল') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-abs','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-abs','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-abs','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('brk-abs','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ele-ecu','electrical','ECU / computer box','ইসিইউ / কম্পিউটার বক্স') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-ecu','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-ecu','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-ecu','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ele-alt','electrical','Alternator','অল্টারনেটর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-alt','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-alt','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-alt','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-alt','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ele-starter','electrical','Starter motor','স্টার্টার মোটর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-starter','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-starter','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-starter','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-starter','Hiace') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ele-coil','electrical','Ignition coils','ইগনিশন কয়েল') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-coil','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-coil','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-coil','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-coil','Corolla') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ele-o2','electrical','Oxygen sensor','অক্সিজেন সেন্সর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-o2','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-o2','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-o2','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-o2','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ele-fuse','electrical','Fuse box','ফিউজ বক্স') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-fuse','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-fuse','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ele-fuse','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ac-comp','ac','AC compressor','এসি কম্প্রেসর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-comp','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-comp','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-comp','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-comp','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-comp','Hiace') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ac-rad','ac','Radiator','রেডিয়েটর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-rad','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-rad','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-rad','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-rad','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-rad','Corolla') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ac-fan','ac','Radiator fan motor','রেডিয়েটর ফ্যান মোটর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-fan','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-fan','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-fan','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-fan','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('ac-pump','ac','Water pump','ওয়াটার পাম্প') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-pump','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-pump','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('ac-pump','Allion') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('body-bumper','body','Front bumper','সামনের বাম্পার') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-bumper','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-bumper','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-bumper','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-bumper','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('body-mirror','body','Side mirror','সাইড মিরর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-mirror','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-mirror','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-mirror','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-mirror','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-mirror','Corolla') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('body-window','body','Door window motor & regulator','জানালার মোটর ও রেগুলেটর') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-window','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-window','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-window','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('body-window','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('lt-head','lights','Headlights','হেডলাইট') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-head','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-head','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-head','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-head','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-head','Corolla') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-head','Hiace') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('lt-tail','lights','Tail lights','টেইল লাইট') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-tail','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-tail','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-tail','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('lt-tail','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('hyb-batt','hybrid','Hybrid battery pack','হাইব্রিড ব্যাটারি প্যাক') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('hyb-batt','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('hyb-batt','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('hyb-pump','hybrid','Hybrid water pump','হাইব্রিড ওয়াটার পাম্প') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('hyb-pump','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('hyb-pump','Noah') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('flt-air','filters','Air filter','এয়ার ফিল্টার') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-air','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-air','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-air','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-air','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-air','Corolla') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-air','Hiace') on conflict do nothing;
insert into public.parts(id,category,en,bn) values('flt-oil','filters','Oil filter','অয়েল ফিল্টার') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-oil','Axio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-oil','Premio') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-oil','Allion') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-oil','Noah') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-oil','Corolla') on conflict do nothing;
insert into public.part_fitments(part_id,model) values('flt-oil','Hiace') on conflict do nothing;

commit;
