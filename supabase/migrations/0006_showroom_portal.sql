-- Phase 3 OWNER REVIEW ONLY. Single-run numbered migration, transactionally applied.
-- IF EXISTS protects policy replacement, not reruns of the whole migration.
-- No seeded tenants/accounts/invitations; no legacy leads/n8n changes.
begin;
alter table public.showroom_members add column active boolean not null default true;
alter table public.showroom_members add column updated_at timestamptz not null default now();
create trigger members_updated before update on public.showroom_members for each row execute function public.set_updated_at();
create trigger members_audit after insert or update on public.showroom_members for each row execute function public.audit_content_write();
create or replace function public.is_showroom_member(p_showroom_id uuid) returns boolean
language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.showroom_members m join public.profiles p on p.id=m.profile_id
 join public.showrooms s on s.id=m.showroom_id where m.showroom_id=p_showroom_id and m.profile_id=auth.uid()
 and m.active and not p.suspended and s.status in ('listed','verified'))
$$;
create or replace function public.is_showroom_owner(p_showroom_id uuid) returns boolean
language sql stable security definer set search_path=public as $$
 select public.is_showroom_member(p_showroom_id) and exists(select 1 from public.showroom_members
 where showroom_id=p_showroom_id and profile_id=auth.uid() and member_role='owner' and active)
$$;
-- Remove direct client writes; narrow SECURITY DEFINER RPCs do scoped writes.
-- RLS remains a second boundary for reads and any future grants.
revoke all on public.vehicles,public.showrooms,public.showroom_members,public.vehicle_images,public.inquiries from authenticated;
revoke all on public.showroom_members from public,anon;
drop policy if exists "vehicles admin write gate" on public.vehicles;
create policy "vehicles tenant gate" on public.vehicles as restrictive for all to authenticated
 using(public.is_admin() or public.is_showroom_member(showroom_id))
 with check(public.is_admin() or public.is_showroom_member(showroom_id));
drop policy if exists "showrooms admin write gate" on public.showrooms;
create policy "showrooms tenant gate" on public.showrooms as restrictive for all to authenticated
 using(public.is_admin() or public.is_showroom_member(id))
 with check(public.is_admin() or public.is_showroom_owner(id));
drop policy if exists "members admin gate" on public.showroom_members;
create policy "members tenant gate" on public.showroom_members as restrictive for all to authenticated
 using(public.is_admin() or (profile_id=auth.uid() and public.is_showroom_member(showroom_id))) with check(public.is_admin());
drop policy if exists "images admin gate" on public.vehicle_images;
create policy "images tenant gate" on public.vehicle_images as restrictive for all to authenticated
 using(public.is_admin() or exists(select 1 from public.vehicles v where v.id=vehicle_id and public.is_showroom_member(v.showroom_id)))
 with check(public.is_admin());
create policy "images tenant read" on public.vehicle_images for select to authenticated
 using(exists(select 1 from public.vehicles v where v.id=vehicle_id and public.is_showroom_member(v.showroom_id)));
-- Immutable inquiry tenant snapshot: vehicle reassignment must not leak old inquiries.
alter table public.inquiries add column portal_showroom_id uuid references public.showrooms(id);
update public.inquiries i set portal_showroom_id=coalesce(i.showroom_id,v.showroom_id) from public.vehicles v where v.id=i.vehicle_id;
update public.inquiries set portal_showroom_id=showroom_id where portal_showroom_id is null and showroom_id is not null;
create function public.route_portal_inquiry() returns trigger language plpgsql security definer set search_path=public as $$
begin
 new.portal_showroom_id:=new.showroom_id;
 if new.vehicle_id is not null then select showroom_id into new.portal_showroom_id from public.vehicles where id=new.vehicle_id;end if;
 return new;
end $$;
revoke all on function public.route_portal_inquiry() from public,anon,authenticated;
create trigger inquiry_tenant_route before insert on public.inquiries for each row execute function public.route_portal_inquiry();
drop policy if exists "inquiries admin gate" on public.inquiries;
-- Replace legacy permissive policies so only the snapshot determines portal access.
drop policy if exists "inquiries read own or showroom/admin" on public.inquiries;
drop policy if exists "inquiries update by showroom/admin" on public.inquiries;
drop policy if exists "inquiries insert authenticated" on public.inquiries;
create policy "inquiries tenant read" on public.inquiries for select to authenticated
 using(public.is_admin() or public.is_showroom_member(portal_showroom_id));
create policy "inquiries tenant gate" on public.inquiries as restrictive for all to authenticated
 using(public.is_admin() or public.is_showroom_member(portal_showroom_id)) with check(public.is_admin());
grant select on public.vehicles,public.showrooms,public.showroom_members,public.vehicle_images,public.inquiries to authenticated;

create table public.showroom_invitations(
 id uuid primary key default gen_random_uuid(), showroom_id uuid not null references public.showrooms(id),
 profile_id uuid not null references public.profiles(id),member_role text not null check(member_role in ('owner','staff')),
 state text not null default 'pending' check(state in ('pending','accepted','revoked')),
 invited_by uuid not null references public.profiles(id),expires_at timestamptz not null default now()+interval '7 days',
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create unique index showroom_invite_pending on public.showroom_invitations(showroom_id,profile_id) where state='pending';
alter table public.showroom_invitations enable row level security;
revoke all on public.showroom_invitations from public,anon,authenticated;
grant select on public.showroom_invitations to authenticated;
create policy "invitation read" on public.showroom_invitations for select to authenticated using(public.is_admin() or (profile_id=auth.uid() and public.current_role() is not null));
create trigger invites_updated before update on public.showroom_invitations for each row execute function public.set_updated_at();
create trigger invites_audit after insert or update on public.showroom_invitations for each row execute function public.audit_content_write();
create function public.admin_invite_showroom(p_showroom uuid,p_profile uuid,p_role text) returns uuid
language plpgsql security definer set search_path=public as $$
declare result uuid;
begin
 if not public.is_admin() or p_role is null or p_role not in ('owner','staff') then raise exception 'forbidden';end if;
 if not exists(select 1 from public.profiles where id=p_profile and not suspended) or not exists(select 1 from public.showrooms where id=p_showroom and status in ('listed','verified')) then raise exception 'account or showroom unavailable';end if;
 insert into public.showroom_invitations(showroom_id,profile_id,member_role,invited_by) values(p_showroom,p_profile,p_role,auth.uid()) returning id into result;
 return result;
end $$;
create function public.accept_showroom_invitation(p_id uuid) returns void
language plpgsql security definer set search_path=public as $$
declare inv public.showroom_invitations;
begin
 select * into inv from public.showroom_invitations where id=p_id for update;
 if inv.id is null or inv.profile_id<>auth.uid() or auth.uid() is null or public.current_role() is null
 or inv.state<>'pending' or inv.expires_at<=now() or not exists(select 1 from public.showrooms where id=inv.showroom_id and status in ('listed','verified')) then raise exception 'invitation unavailable';end if;
 insert into public.showroom_members(showroom_id,profile_id,member_role,active) values(inv.showroom_id,auth.uid(),inv.member_role,true)
 on conflict(showroom_id,profile_id) do update set member_role=excluded.member_role,active=true;
 update public.showroom_invitations set state='accepted' where id=p_id;
end $$;
create function public.admin_revoke_showroom_access(p_id uuid,p_invitation boolean) returns void
language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden';end if;
 if p_invitation then update public.showroom_invitations set state='revoked' where id=p_id and state='pending';
 if not found then raise exception 'invitation unavailable';end if;
 else
  update public.showroom_members set active=false where id=p_id and active;
  if not found then raise exception 'record unavailable or already revoked';end if;
  -- Old pending invitations must not restore revoked membership.
  update public.showroom_invitations set state='revoked' where state='pending' and (showroom_id,profile_id) in (select showroom_id,profile_id from public.showroom_members where id=p_id);
 end if;
end $$;
create function public.portal_save_vehicle(p_showroom uuid,p_id text,p_version text,p_data jsonb)
returns text language plpgsql security definer set search_path=public as $$
declare t text; allowed text[]; col text; cols text; vals text; assignments text;
 old_row jsonb; result text; clean jsonb; k text; val text;
begin
 if not public.is_showroom_member(p_showroom) then raise exception 'forbidden';end if;
 if p_data ? 'showroom_id' or p_data ? 'owner_id' or p_data ? 'external_id' then raise exception 'tenant fields immutable';end if;
 if p_data ? 'location' and p_data->>'location' is not null and p_data->>'location' not in ('Uttara','Dhaka','Bangladesh','Uttara, Dhaka','Uttara, Dhaka, Bangladesh','Not stated') then raise exception 'area only';end if;
 if p_data ? 'status' and p_data->>'status' not in ('draft','published','sold','archived') then raise exception 'invalid status';end if;
 t:='vehicles'; allowed:=array['slug','make','model','year','reg_year','colour','asking_price','mileage_km','engine_cc','fuel','fuel_detail','highlights','papers','tax_token_expired','fitness_valid_to','tax_token_valid_to','cng_valid_to','condition','transmission','body_type','location','listed_date','showroom_id','status'];
 if p_data is null or jsonb_typeof(p_data)<>'object' or p_data='{}'::jsonb then raise exception 'invalid content'; end if;
 for k,val in select key,value from jsonb_each_text(p_data) loop
  if not(k=any(allowed)) then raise exception 'unknown field'; end if;
  if k not in ('address','phone') and val ~* '(01[3-9][0-9]{8}|[A-Z]{2,4}[0-9]{2}-[0-9]{6,8}|Dhaka[ -]*Metro|<(script|iframe)|(?:chassis|engine number|registered owner|floor price)[ ]*[:=])' then raise exception 'private content rejected'; end if;
 end loop;
  if (p_data ? 'asking_price' and (p_data->>'asking_price')::bigint<0)
   or (p_data ? 'mileage_km' and (p_data->>'mileage_km')::bigint<0)
   or (p_data ? 'engine_cc' and (p_data->>'engine_cc')::bigint<0) then raise exception 'invalid numeric value'; end if;
 if p_data->>'papers' ~* 'all updated' then
  if coalesce(p_data->>'fitness_valid_to','')='' or coalesce(p_data->>'tax_token_valid_to','')='' or coalesce(p_data->>'cng_valid_to','')=''
  or (p_data->>'fitness_valid_to')::date<(timezone('Asia/Dhaka',now())::date) or (p_data->>'tax_token_valid_to')::date<(timezone('Asia/Dhaka',now())::date) or (p_data->>'cng_valid_to')::date<(timezone('Asia/Dhaka',now())::date) then raise exception 'paper expiry dates must be verified';end if;
 end if;
 if p_data->>'tax_token_valid_to' is not null then p_data:=p_data||jsonb_build_object('tax_token_expired',(p_data->>'tax_token_valid_to')::date<(timezone('Asia/Dhaka',now())::date));end if;
 if p_id is not null then
  execute format('select to_jsonb(x) from public.%I x where id::text=$1 for update',t) into old_row using p_id;
  if old_row is null or old_row->>'showroom_id' is distinct from p_showroom::text then raise exception 'record missing';end if;
  if p_version is null or (old_row->>'updated_at')::timestamptz is distinct from p_version::timestamptz then raise exception 'edit conflict'; end if;
 end if;
 clean:=p_data||jsonb_build_object('showroom_id',p_showroom);
 for col in select key from jsonb_each(clean) order by key loop
  cols:=concat_ws(',',cols,format('%I',col));
  vals:=concat_ws(',',vals,format('r.%I',col));
  assignments:=concat_ws(',',assignments,format('%I=r.%I',col,col));
 end loop;
 if p_id is null then
  execute format('insert into public.%I (%s) select %s from jsonb_populate_record(null::public.%I,$1) r returning id::text',t,cols,vals,t) into result using clean;
 else
  execute format('update public.%I x set %s from jsonb_populate_record(null::public.%I,$1) r where x.id::text=$2 returning x.id::text',t,assignments,t) into result using clean,p_id;
 end if;
 return result;
end $$;

create function public.portal_save_profile(p_showroom uuid,p_version timestamptz,p_data jsonb) returns void
language plpgsql security definer set search_path=public as $$
begin
 if not public.is_showroom_owner(p_showroom) then raise exception 'owner required';end if;
 if exists(select 1 from jsonb_object_keys(p_data) k where k not in ('name','hours','address','phone')) then raise exception 'unknown field';end if;
 if coalesce(length(trim(p_data->>'name')),0) not between 1 and 180 or length(coalesce(p_data->>'hours',''))>180 or length(coalesce(p_data->>'address',''))>500 or length(coalesce(p_data->>'phone',''))>40 then raise exception 'invalid profile';end if;
 if coalesce(p_data->>'name','') ~* '(01[3-9][0-9]{8}|[A-Z]{2,4}[0-9]{2}-[0-9]{6,8}|Dhaka[ -]*Metro|<(script|iframe)|(?:chassis|engine number|registered owner|floor price)[ ]*[:=])'
  or coalesce(p_data->>'hours','') ~* '(01[3-9][0-9]{8}|[A-Z]{2,4}[0-9]{2}-[0-9]{6,8}|Dhaka[ -]*Metro|<(script|iframe)|(?:chassis|engine number|registered owner|floor price)[ ]*[:=])'
  then raise exception 'private content rejected';end if;
 update public.showrooms set name=p_data->>'name',hours=p_data->>'hours',address=coalesce(p_data->>'address',''),phone=p_data->>'phone'
 where id=p_showroom and updated_at=p_version;
 if not found then raise exception 'edit conflict';end if;
end $$;
create function public.portal_inquiry_status(p_id uuid,p_status text,p_version timestamptz) returns void
language plpgsql security definer set search_path=public as $$
begin
 if p_status is null or p_status not in ('new','contacted','viewing','closed') then raise exception 'invalid status';end if;
 update public.inquiries set workflow_status=p_status,status=case p_status when 'closed' then 'closed' when 'new' then 'open' else 'answered' end
 where id=p_id and updated_at=p_version and public.is_showroom_member(portal_showroom_id);
 if not found then raise exception 'record unavailable or edit conflict';end if;
end $$;
revoke all on function public.admin_invite_showroom(uuid,uuid,text) from public,anon;
grant execute on function public.admin_invite_showroom(uuid,uuid,text) to authenticated;
revoke all on function public.accept_showroom_invitation(uuid) from public,anon;
grant execute on function public.accept_showroom_invitation(uuid) to authenticated;
revoke all on function public.admin_revoke_showroom_access(uuid,boolean) from public,anon;
grant execute on function public.admin_revoke_showroom_access(uuid,boolean) to authenticated;
revoke all on function public.portal_save_vehicle(uuid,text,text,jsonb) from public,anon;
grant execute on function public.portal_save_vehicle(uuid,text,text,jsonb) to authenticated;
revoke all on function public.portal_save_profile(uuid,timestamptz,jsonb) from public,anon;
grant execute on function public.portal_save_profile(uuid,timestamptz,jsonb) to authenticated;
revoke all on function public.portal_inquiry_status(uuid,text,timestamptz) from public,anon;
grant execute on function public.portal_inquiry_status(uuid,text,timestamptz) to authenticated;
-- Only public tenant identity is a safe storefront slug, never private contacts.
create or replace view public.public_vehicles with (security_barrier=true) as
 select v.id,v.external_id,v.slug,v.make,v.model,v.year,v.reg_year,v.colour,v.asking_price,v.mileage_km,
 v.engine_cc,v.fuel,v.fuel_detail,v.papers,v.tax_token_expired,v.fitness_valid_to,v.condition,
 v.transmission,v.body_type,v.location,v.highlights,v.listed_date,v.tax_token_valid_to,v.cng_valid_to,
 s.slug as showroom_slug
 from public.vehicles v left join public.showrooms s on s.id=v.showroom_id
 where v.status='published' and (v.showroom_id is null or s.status in ('listed','verified')) offset 0;
revoke all on public.public_vehicles from public,anon,authenticated;
grant select on public.public_vehicles to anon,authenticated;
notify pgrst, 'reload schema';
commit;
