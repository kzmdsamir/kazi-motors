import { ROLES } from "@/lib/admin-config";
import { formatTimestampDhaka } from "@/lib/format";
import { requireAdmin } from '@/lib/server/authorization';
import { DataTable } from './DataTable';
import { WorkflowForm,DeliveryControls } from './WorkflowForms';
import type { AdminSearch } from './ContentSection';
export async function OperationsSection({section,search}:{section:'inquiries'|'users'|'audit'|'sync';search:AdminSearch}){
 const {db,user}=await requireAdmin();const tables={inquiries:'inquiries',users:'profiles',audit:'audit_logs',sync:'sheet_sync_runs'};const table=tables[section];
 const page=Math.min(10000,Math.max(1,parseInt(search.page||'1')||1));const q=(search.q||'').slice(0,100).replace(/[%_,()]/g,'');
 const searches={inquiries:'buyer_name',users:'display_name',audit:'action',sync:'source_label'};
 const cols={inquiries:'id,buyer_name,kind,workflow_status,created_at',users:'id,display_name,role,suspended,updated_at',audit:'id,action,target_type,created_at',sync:'id,source_label,status,rows_written,started_at'};
 const filterKey=section==='inquiries'?'workflow_status':section==='users'?'role':section==='sync'?'status':'action';
 const filters=section==='inquiries'?['new','contacted','viewing','closed']:section==='users'?[...ROLES]:section==='sync'?['running','ok','failed']:['insert','update'];
 let query=db.from(table).select(cols[section],{count:'exact'}).order(section==='sync'?'started_at':section==='users'?'updated_at':'created_at',{ascending:false}).range((page-1)*20,page*20-1);
 if(q)query=query.ilike(searches[section],`%${q}%`);if(search.filter&&filters.includes(search.filter))query=query.eq(filterKey,search.filter);
 const result=await query;let record:Record<string,unknown>|null=null;
 const selectedCols={inquiries:'id,buyer_name,buyer_phone,message,kind,workflow_status,updated_at',users:'id,display_name,role,suspended,updated_at',audit:'id,actor_role,action,target_type,created_at,metadata_diff',sync:'id,source_label,status,rows_fetched,rows_written,rows_skipped,started_at,finished_at'};
 if(search.edit){const r=await db.from(table).select(selectedCols[section]).eq('id',search.edit).maybeSingle();record=r.data as unknown as Record<string,unknown>|null;}
 let superAdmin=false;if(section==='users'){const r=await db.from('profiles').select('role').eq('id',user.id).single();superAdmin=r.data?.role==='Super Administrator';}
 const deliveries=section==='inquiries'&&record?await db.from('inquiry_delivery_outbox').select('id,state,attempts,next_attempt_at').eq('inquiry_id',record.id).maybeSingle():null;
 const rows=result.data as unknown as Record<string,unknown>[]|null;
 return <><h1 className="text-3xl font-bold capitalize">{section}</h1>{section==='sync'&&<p className="my-4 rounded border border-amber-600 p-4 text-sm">Run history is read-only. Server-triggered sheet sync and conflict controls arrive in Phase 5; no trigger is available here.</p>}{section==='users'&&<p className="my-4 text-sm text-secondary">Existing profiles only. Auth-account creation is not available here; use the owner’s approved secure provisioning process. Role/suspension changes require Super Administrator.</p>}{section==='inquiries'&&<><p className="mt-3 text-sm text-secondary">Private contacts. Webhook delivery uses a durable retry queue; saved does not mean delivered.</p><DeliveryControls/></>}
 <form className="mt-5 flex flex-wrap gap-3"><input className="min-w-0 rounded border border-subtle bg-surface p-2" name="q" placeholder={`Search ${searches[section]}`} aria-label="Search records" defaultValue={q}/><select name="filter" aria-label="Filter records" className="rounded border border-subtle bg-surface p-2" defaultValue={search.filter||''}><option value="">All</option>{filters.map(f=><option key={f}>{f}</option>)}</select><button className="rounded bg-elevated px-4 py-2">Search</button></form>
 {result.error?<p role="alert" className="mt-5 border border-amber-600 p-4">Live section unavailable. Check permissions and migration 0005.</p>:<DataTable rows={rows||[]} columns={[{key:searches[section],label:'Record'},{key:section==='audit'?'target_type':filterKey,label:'State / target'},{key:section==='sync'?'started_at':section==='users'?'updated_at':'created_at',label:'Asia/Dhaka time'}]} page={page} total={result.count??0} base={`/admin/${section}`} query={q} filter={search.filter}/>}
 {search.edit&&!record&&<p className="mt-5" role="alert">Record unavailable.</p>}
 {record&&<section className="mt-6 rounded-lg border border-subtle bg-surface p-5"><h2 className="text-lg font-bold">Record details</h2><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{Object.entries(record).filter(([k])=>k!=='metadata_diff').map(([k,v])=><div key={k} className="min-w-0"><dt className="text-secondary">{k.replaceAll('_',' ')}</dt><dd className="break-words whitespace-pre-wrap tabular-nums">{v==null?'Not stated':/_at$/.test(k)?formatTimestampDhaka(String(v)):String(v)}</dd></div>)}</dl>
 {section==='audit'&&<p className="mt-4 text-sm text-secondary">Changed columns: {Array.isArray((record.metadata_diff as {changed_columns?:unknown})?.changed_columns)?((record.metadata_diff as {changed_columns:string[]}).changed_columns.join(', ')||'None recorded'):'Not recorded'}. Field values are not shown.</p>}
 {section==='inquiries'&&<><WorkflowForm kind="inquiry" record={record}/><div className="mt-5 text-sm">Delivery: {deliveries?.error?'Unavailable':deliveries?.data?`${deliveries.data.state} · ${deliveries.data.attempts} attempts · next ${formatTimestampDhaka(deliveries.data.next_attempt_at)} BST`:'No delivery queued (legacy inquiry)'}{deliveries?.data?.state==='failed'&&<DeliveryControls failedId={deliveries.data.id}/>}</div></>}
 {section==='users'&&(superAdmin&&record.id!==user.id?<WorkflowForm kind="user" record={record}/>:<p className="mt-4 text-sm text-amber-400">{record.id===user.id?'Self role/suspension changes are disabled.':'Read-only: Super Administrator required to change access.'}</p>)}
 </section>}
 </>;
}
