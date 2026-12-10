-- OWNER REVIEW ONLY. Phase 2: no production application by the agent.
-- No business records deleted; leads, error_queue and n8n schema untouched.
begin;

-- PostgreSQL cannot drop a view column with CREATE OR REPLACE VIEW.
drop view if exists public.public_showrooms;
create view public.public_showrooms with (security_barrier=true) as
 select slug,name,sector,type,rating_value,rating_count,hours,image,image_alt,logo,logo_alt
 from public.showrooms where status in ('listed','verified') offset 0;
revoke all on public.public_showrooms from public,anon,authenticated;
grant select on public.public_showrooms to anon,authenticated;

alter table public.vehicles add column tax_token_valid_to date;
alter table public.vehicles add column cng_valid_to date;
create or replace view public.public_vehicles with (security_barrier=true) as
 select id,external_id,slug,make,model,year,reg_year,colour,asking_price,mileage_km,
 engine_cc,fuel,fuel_detail,papers,tax_token_expired,fitness_valid_to,condition,
 transmission,body_type,location,highlights,listed_date,tax_token_valid_to,cng_valid_to
 from public.vehicles where status='published' offset 0;
revoke all on public.public_vehicles from public,anon,authenticated;
grant select on public.public_vehicles to anon,authenticated;
alter table public.homepage_content add column title_bn text;
alter table public.homepage_content add column body_bn text;
alter table public.part_fitments add column active boolean not null default true;
drop policy if exists "fitments read" on public.part_fitments;
create policy "fitments read" on public.part_fitments for select using(
 (active and exists(select 1 from public.parts p where p.id=part_id and p.active)) or public.is_admin());
create trigger parts_updated_at before update on public.parts for each row execute function public.set_updated_at();
create trigger homepage_updated_at before update on public.homepage_content for each row execute function public.set_updated_at();
create trigger homepage_audit after insert or update on public.homepage_content for each row execute function public.audit_content_write();
create trigger profiles_audit after update on public.profiles for each row execute function public.audit_content_write();

alter table public.vehicle_images add column active boolean not null default true;
alter table public.vehicle_images add column updated_at timestamptz not null default now();
create trigger images_updated_at before update on public.vehicle_images for each row execute function public.set_updated_at();
create or replace view public.public_vehicle_images with (security_barrier=true) as
 select i.vehicle_id,i.storage_path,i.view,i.category,i.sort_order,i.width,i.height
 from public.vehicle_images i join public.vehicles v on v.id=i.vehicle_id
 where v.status='published' and i.active and i.category in ('exterior','interior');
revoke all on public.public_vehicle_images from public,anon,authenticated;
grant select on public.public_vehicle_images to anon,authenticated;
create function public.admin_image_metadata(p_id uuid,p_alt text,p_category text,p_order integer,p_active boolean,p_version timestamptz)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() or p_alt is null or length(trim(p_alt)) not between 1 and 180 or p_category not in ('exterior','interior') or p_order not between 0 and 1000 or p_active is null then raise exception 'invalid image';end if;
 update public.vehicle_images set view=trim(p_alt),category=p_category,sort_order=p_order,active=p_active where id=p_id and updated_at=p_version;
 if not found then raise exception 'edit conflict';end if;
end $$;
revoke all on function public.admin_image_metadata(uuid,text,text,integer,boolean,timestamptz) from public,anon;
grant execute on function public.admin_image_metadata(uuid,text,text,integer,boolean,timestamptz) to authenticated;

-- Restricted RPC, not a generic table API. Unknown columns are rejected in SQL
-- as well as server validation; optimistic versions prevent lost updates.
create function public.admin_save_content(p_entity text,p_id text,p_version text,p_data jsonb)
returns text language plpgsql security definer set search_path=public as $$
declare t text; allowed text[]; col text; cols text; vals text; assignments text;
 old_row jsonb; result text; clean jsonb; k text; val text;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 case p_entity
 when 'vehicles' then t:='vehicles'; allowed:=array['slug','make','model','year','reg_year','colour','asking_price','mileage_km','engine_cc','fuel','fuel_detail','highlights','papers','tax_token_expired','fitness_valid_to','tax_token_valid_to','cng_valid_to','condition','transmission','body_type','location','listed_date','showroom_id','status'];
 when 'showrooms' then t:='showrooms'; allowed:=array['slug','name','sector','type','hours','address','phone','status'];
 when 'parts' then t:='parts'; allowed:=array['id','category','en','bn','active','fits'];
 when 'homepage' then t:='homepage_content'; allowed:=array['slot','title','body','title_bn','body_bn','active'];
 else raise exception 'unknown entity'; end case;
 if p_data is null or jsonb_typeof(p_data)<>'object' or p_data='{}'::jsonb then raise exception 'invalid content'; end if;
 for k,val in select key,value from jsonb_each_text(p_data) loop
  if not(k=any(allowed)) then raise exception 'unknown field'; end if;
  if k not in ('address','phone') and val ~* '(01[3-9][0-9]{8}|[A-Z]{2,4}[0-9]{2}-[0-9]{6,8}|Dhaka[ -]*Metro|<(script|iframe)|(?:chassis|engine number|registered owner|floor price)[ ]*[:=])' then raise exception 'private content rejected'; end if;
 end loop;
 if p_entity='vehicles' then
  if (p_data ? 'asking_price' and (p_data->>'asking_price')::bigint<0)
   or (p_data ? 'mileage_km' and (p_data->>'mileage_km')::bigint<0)
   or (p_data ? 'engine_cc' and (p_data->>'engine_cc')::bigint<0) then raise exception 'invalid numeric value'; end if;
 end if;
 if p_entity='vehicles' and p_data->>'papers' ~* 'all updated' then
  if coalesce(p_data->>'fitness_valid_to','')='' or coalesce(p_data->>'tax_token_valid_to','')='' or coalesce(p_data->>'cng_valid_to','')=''
  or (p_data->>'fitness_valid_to')::date<(timezone('Asia/Dhaka',now())::date) or (p_data->>'tax_token_valid_to')::date<(timezone('Asia/Dhaka',now())::date) or (p_data->>'cng_valid_to')::date<(timezone('Asia/Dhaka',now())::date) then raise exception 'paper expiry dates must be verified';end if;
 end if;
 if p_entity='vehicles' and p_data->>'tax_token_valid_to' is not null then p_data:=p_data||jsonb_build_object('tax_token_expired',(p_data->>'tax_token_valid_to')::date<(timezone('Asia/Dhaka',now())::date));end if;
 if p_entity='parts' and (not(p_data ? 'fits') or jsonb_typeof(p_data->'fits')<>'array' or jsonb_array_length(p_data->'fits')=0) then raise exception 'fitments required'; end if;
 if p_entity='homepage' and p_data->>'slot' not in ('hero','announcement') then raise exception 'unsupported slot'; end if;
 if p_id is not null then
  execute format('select to_jsonb(x) from public.%I x where id::text=$1 for update',t) into old_row using p_id;
  if old_row is null then raise exception 'record missing'; end if;
  if p_version is null or (old_row->>'updated_at')::timestamptz is distinct from p_version::timestamptz then raise exception 'edit conflict'; end if;
  if p_entity='parts' and p_data->>'id' is distinct from p_id then raise exception 'part ID immutable'; end if;
 end if;
 clean:=p_data-'fits';
 if p_entity='showrooms' and p_id is null then clean:=jsonb_build_object('address','')||clean; end if;
 if p_entity='homepage' then clean:=clean||jsonb_build_object('updated_by',auth.uid()); end if;
 for col in select key from jsonb_each(clean) order by key loop
  if p_id is not null and col='id' then continue; end if;
  cols:=concat_ws(',',cols,format('%I',col));
  vals:=concat_ws(',',vals,format('r.%I',col));
  assignments:=concat_ws(',',assignments,format('%I=r.%I',col,col));
 end loop;
 if p_id is null then
  execute format('insert into public.%I (%s) select %s from jsonb_populate_record(null::public.%I,$1) r returning id::text',t,cols,vals,t) into result using clean;
 else
  execute format('update public.%I x set %s from jsonb_populate_record(null::public.%I,$1) r where x.id::text=$2 returning x.id::text',t,assignments,t) into result using clean,p_id;
 end if;
 if p_entity='parts' then
  update public.part_fitments set active=false where part_id=result and active;
  insert into public.part_fitments(part_id,model,active) select result,value,true from jsonb_array_elements_text(p_data->'fits') on conflict(part_id,model) do update set active=true;
 end if;
 return result;
end $$;
revoke all on function public.admin_save_content(text,text,text,jsonb) from public,anon;
grant execute on function public.admin_save_content(text,text,text,jsonb) to authenticated;

create function public.admin_archive_content(p_entity text,p_id text,p_version text)
returns void language plpgsql security definer set search_path=public as $$
declare d jsonb;
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 case p_entity
 when 'vehicles' then d:='{"status":"archived"}';
 when 'showrooms' then d:='{"status":"suspended"}';
 when 'homepage' then select jsonb_build_object('slot',slot,'active',false) into d from public.homepage_content where id::text=p_id;
 when 'parts' then
  select jsonb_build_object('id',p_id,'active',false,'fits',coalesce(jsonb_agg(model),'[]'::jsonb)) into d from public.part_fitments where part_id=p_id and active;
 else raise exception 'unknown entity'; end case;
 perform public.admin_save_content(p_entity,p_id,p_version,d);
end $$;
revoke all on function public.admin_archive_content(text,text,text) from public,anon;
grant execute on function public.admin_archive_content(text,text,text) to authenticated;

-- Profile operations are deliberately Super Administrator only. No auth-account
-- creation, deletion or privileged provisioning endpoint is added.
create function public.admin_update_user(p_id uuid,p_role public.app_role,p_suspended boolean,p_version timestamptz)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.has_role('Super Administrator') or p_id=auth.uid() then raise exception 'forbidden'; end if;
 -- Serialize role changes so two callers cannot concurrently remove the last super admin.
 perform pg_advisory_xact_lock(5005005);
 if not exists(select 1 from public.profiles where id=p_id and updated_at=p_version for update) then raise exception 'edit conflict'; end if;
 if exists(select 1 from public.profiles where id=p_id and role='Super Administrator' and not suspended)
 and (p_role<>'Super Administrator' or p_suspended)
 and (select count(*) from public.profiles where role='Super Administrator' and not suspended)<=1 then raise exception 'last super administrator'; end if;
 update public.profiles set role=p_role,suspended=p_suspended where id=p_id;
end $$;
revoke all on function public.admin_update_user(uuid,public.app_role,boolean,timestamptz) from public,anon;
grant execute on function public.admin_update_user(uuid,public.app_role,boolean,timestamptz) to authenticated;

-- Inquiry workflow is additive; original open/answered/closed values stay valid.
alter table public.inquiries add column buyer_name text;
alter table public.inquiries add column buyer_phone text;
alter table public.inquiries add column part_id text references public.parts(id);
alter table public.inquiries add column submission_id uuid unique;
alter table public.inquiries add column workflow_status text not null default 'new'
 check(workflow_status in ('new','contacted','viewing','closed'));
alter table public.inquiries add column updated_at timestamptz not null default now();
-- Preserve preexisting workflow meaning rather than resetting answered/closed rows.
update public.inquiries set workflow_status=case status when 'closed' then 'closed' when 'answered' then 'contacted' else 'new' end;
alter table public.inquiries drop constraint if exists inquiries_kind_check;
alter table public.inquiries add constraint inquiries_kind_check check(kind in ('vehicle','part','showroom','auction','general','sell'));
create trigger inquiries_updated_at before update on public.inquiries for each row execute function public.set_updated_at();
create trigger inquiries_audit after insert or update on public.inquiries for each row execute function public.audit_content_write();
-- Phase 2 inbox is admin-only; tenant inquiry routing comes in Phase 3.
create policy "inquiries admin gate" on public.inquiries as restrictive for all to authenticated using(public.is_admin()) with check(public.is_admin());
revoke all on public.inquiries from anon;
revoke insert,update,delete on public.inquiries from authenticated;

create table public.inquiry_rate_limits(
 key_hash text primary key, window_start timestamptz not null default now(), requests integer not null default 1 check(requests>0)
);
create table public.inquiry_delivery_outbox(
 id uuid primary key default gen_random_uuid(), inquiry_id uuid not null unique references public.inquiries(id),
 state text not null default 'pending' check(state in ('pending','processing','delivered','failed')),
 attempts integer not null default 0, next_attempt_at timestamptz not null default now(),
 lease_token uuid, lease_until timestamptz, delivered_at timestamptz,
 last_error text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index inquiry_delivery_due on public.inquiry_delivery_outbox(state,next_attempt_at);
alter table public.inquiry_rate_limits enable row level security;
alter table public.inquiry_delivery_outbox enable row level security;
revoke all on public.inquiry_rate_limits,public.inquiry_delivery_outbox from public,anon,authenticated;
grant select on public.inquiry_delivery_outbox to authenticated;
create policy "outbox admin read" on public.inquiry_delivery_outbox for select to authenticated using(public.is_admin());
create trigger outbox_audit after insert or update on public.inquiry_delivery_outbox for each row execute function public.audit_content_write();

-- Only server service-role may submit. Rate limiting and durable inquiry/outbox
-- inserts are atomic. Browser never gets a service key or direct table access.
create function public.submit_inquiry(p_submission uuid,p_kind text,p_reference text,p_name text,p_phone text,p_message text,p_ip_hash text,p_phone_hash text)
returns uuid language plpgsql security definer set search_path=public as $$
declare existing uuid; target_vehicle uuid; target_showroom uuid; target_part text; created uuid; k text; n integer;
begin
 if p_submission is null or p_kind not in ('vehicle','showroom','part','sell','general')
 or p_name is null or length(trim(p_name)) not between 1 and 100
 or p_phone is null or p_phone !~ '^8801[3-9][0-9]{8}$'
 or p_message is null or length(trim(p_message)) not between 10 and 3000
 or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
 or p_phone_hash is null or p_phone_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid inquiry'; end if;
 -- Serialize same idempotency key before checking existence.
 perform pg_advisory_xact_lock(hashtextextended(p_submission::text,0));
 select id into existing from public.inquiries where submission_id=p_submission;
 if existing is not null then return existing; end if;
 foreach k in array array['ip:'||p_ip_hash,'phone:'||p_phone_hash] loop
  insert into public.inquiry_rate_limits(key_hash) values(k)
  on conflict(key_hash) do update set
   requests=case when inquiry_rate_limits.window_start<now()-interval '15 minutes' then 1 else inquiry_rate_limits.requests+1 end,
   window_start=case when inquiry_rate_limits.window_start<now()-interval '15 minutes' then now() else inquiry_rate_limits.window_start end
  returning requests into n;
  if n>(case when k like 'ip:%' then 5 else 3 end) then raise exception 'rate limited'; end if;
 end loop;
 if p_kind='vehicle' then select id into target_vehicle from public.vehicles where slug=p_reference and status='published';if target_vehicle is null then raise exception 'listing unavailable';end if; end if;
 if p_kind='showroom' then select id into target_showroom from public.showrooms where slug=p_reference and status in ('listed','verified');if target_showroom is null then raise exception 'listing unavailable';end if; end if;
 if p_kind='part' then select id into target_part from public.parts where id=p_reference and active;if target_part is null then raise exception 'listing unavailable';end if; end if;
 insert into public.inquiries(submission_id,kind,buyer_name,buyer_phone,message,vehicle_id,showroom_id,part_id,contact_channel)
 values(p_submission,p_kind,trim(p_name),p_phone,trim(p_message),target_vehicle,target_showroom,target_part,'website') returning id into created;
 insert into public.inquiry_delivery_outbox(inquiry_id) values(created);
 return created;
end $$;
revoke all on function public.submit_inquiry(uuid,text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_inquiry(uuid,text,text,text,text,text,text,text) to service_role;

create function public.admin_inquiry_status(p_id uuid,p_status text,p_version timestamptz)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() or p_status not in ('new','contacted','viewing','closed') then raise exception 'forbidden';end if;
 update public.inquiries set workflow_status=p_status,status=case p_status when 'closed' then 'closed' when 'new' then 'open' else 'answered' end where id=p_id and updated_at=p_version;
 if not found then raise exception 'edit conflict';end if;
end $$;
revoke all on function public.admin_inquiry_status(uuid,text,timestamptz) from public,anon;
grant execute on function public.admin_inquiry_status(uuid,text,timestamptz) to authenticated;

create function public.claim_inquiry_deliveries(p_limit integer default 5)
returns table(id uuid,lease_token uuid,inquiry_id uuid,kind text,buyer_name text,buyer_phone text,message text,vehicle_id uuid,showroom_id uuid,part_id text)
language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() and coalesce(auth.role(),'')<>'service_role' then raise exception 'forbidden';end if;
 return query with due as (
  select o.id from public.inquiry_delivery_outbox o where o.attempts<8 and
   ((o.state in ('pending','failed') and o.next_attempt_at<=now()) or (o.state='processing' and o.lease_until<now()))
  order by o.created_at for update skip locked limit least(greatest(p_limit,1),5)
 ), claimed as (
  update public.inquiry_delivery_outbox o set state='processing',attempts=o.attempts+1,lease_token=gen_random_uuid(),lease_until=now()+interval '2 minutes',updated_at=now()
  from due where o.id=due.id returning o.*
 ) select c.id,c.lease_token,c.inquiry_id,i.kind,i.buyer_name,i.buyer_phone,i.message,i.vehicle_id,i.showroom_id,i.part_id from claimed c join public.inquiries i on i.id=c.inquiry_id;
end $$;
revoke all on function public.claim_inquiry_deliveries(integer) from public,anon;
grant execute on function public.claim_inquiry_deliveries(integer) to authenticated,service_role;
create function public.finish_inquiry_delivery(p_id uuid,p_lease uuid,p_success boolean)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() and coalesce(auth.role(),'')<>'service_role' then raise exception 'forbidden';end if;
 update public.inquiry_delivery_outbox set state=case when p_success then 'delivered' else 'failed' end,
 delivered_at=case when p_success then now() else null end,
 last_error=case when p_success then null else 'Webhook delivery failed; response body not stored' end,
 next_attempt_at=now()+make_interval(secs=>least(3600,30*power(2,attempts)::int)),lease_until=null,lease_token=null,updated_at=now()
 where id=p_id and lease_token=p_lease and state='processing';
 if not found then raise exception 'lease lost';end if;
end $$;
revoke all on function public.finish_inquiry_delivery(uuid,uuid,boolean) from public,anon;
grant execute on function public.finish_inquiry_delivery(uuid,uuid,boolean) to authenticated,service_role;
create function public.admin_retry_inquiry_delivery(p_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'forbidden';end if;
 update public.inquiry_delivery_outbox set state='pending',attempts=0,next_attempt_at=now(),last_error=null,updated_at=now() where id=p_id and state='failed';
 if not found then raise exception 'only failed deliveries may be retried';end if;
end $$;
revoke all on function public.admin_retry_inquiry_delivery(uuid) from public,anon;
grant execute on function public.admin_retry_inquiry_delivery(uuid) to authenticated;
-- Admin interfaces archive. Existing table-level DELETE grants must not bypass it.
revoke delete on public.vehicles,public.showrooms,public.vehicle_images,public.parts,
 public.part_fitments,public.homepage_content,public.profiles,public.inquiries from anon,authenticated;
notify pgrst, 'reload schema';
commit;
