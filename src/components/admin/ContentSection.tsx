import { requireAdmin } from '@/lib/server/authorization';
import { CONTENT,type Entity,type Field } from '@/lib/admin-config';
import { DataTable } from './DataTable';
import { ContentEditor } from './ContentEditor';
import { ImageManager } from './ImageManager';
import Link from 'next/link';
import { T } from '@/components/T';
export type AdminSearch={q?:string;page?:string;filter?:string;edit?:string};
export async function ContentSection({entity,search}:{entity:Entity;search:AdminSearch}){
 const {db}=await requireAdmin();const spec=CONTENT[entity];const table=entity==='homepage'?'homepage_content':entity;
 const page=Math.min(10000,Math.max(1,parseInt(search.page||'1')||1));const q=(search.q||'').slice(0,100).replace(/[%_,()]/g,'');
 const selectCols=[...new Set(['id','updated_at',...(spec.fields as Field[]).map(f=>f.key).filter(k=>k!=='fits'),...(entity==='showrooms'?['image']:[])])].join(',');
 const status=(spec.fields as Field[]).find(f=>f.key==='status');
 let query=db.from(table).select(selectCols,{count:'exact'}).order('updated_at',{ascending:false}).range((page-1)*20,page*20-1);
 if(q)query=query.ilike(spec.search,`%${q}%`);
 if(search.filter&&status?.options?.includes(search.filter))query=query.eq('status',search.filter);
 const result=await query;let record:Record<string,unknown>|null=null;let images:Record<string,unknown>[]=[];let detailError=false;
 if(search.edit&&search.edit!=='new'){const r=await db.from(table).select(selectCols).eq('id',search.edit).maybeSingle();record=r.data as unknown as Record<string,unknown>|null;detailError=!!r.error||!record;
 if(record&&entity==='parts'){const fit=await db.from('part_fitments').select('model').eq('part_id',record.id).eq('active',true);if(fit.error)detailError=true;record.fits=(fit.data||[]).map(f=>f.model).join(', ');}
 if(record&&entity==='vehicles'){const r=await db.from('vehicle_images').select('id,storage_path,view,category,sort_order,active,updated_at').eq('vehicle_id',record.id).order('sort_order');images=r.data||[];if(r.error)detailError=true;}}
 return <><h1 className="text-3xl font-bold"><T en={spec.title} bn={(spec as {titleBn?:string}).titleBn ?? spec.title} /></h1><p className="mt-2 text-secondary"><T en="Live database records · server pagination · no hard delete" bn="লাইভ ডাটাবেস রেকর্ড · সার্ভার পেজিনেশন · হার্ড ডিলিট নেই" /></p><form className="mt-5 flex flex-wrap gap-3"><input className="min-w-0 rounded border border-subtle bg-surface p-2" name="q" defaultValue={q} placeholder={spec.search} aria-label="Search records"/>{status&&<select className="rounded border border-subtle bg-surface p-2" name="filter" defaultValue={search.filter||''}><option value=""><T en="All statuses" bn="সব অবস্থা" /></option>{status.options?.map(s=><option key={s}>{s}</option>)}</select>}<button className="rounded bg-elevated px-4"><T en="Search" bn="খুঁজুন" /></button><Link className="rounded border border-subtle px-4 py-2" href={`/admin/${entity}?edit=new`}><T en="New record" bn="নতুন রেকর্ড" /></Link></form>
 {result.error?<p role="alert" className="mt-6 rounded border border-amber-600 p-4"><T en="Live records unavailable. Check permissions and apply reviewed migration 0005. No fallback data is editable here." bn="লাইভ রেকর্ড অনুপলব্ধ। অনুমতি দেখে পর্যালোচিত মাইগ্রেশন 0005 প্রয়োগ করুন। এখানে কোনো ফলব্যাক ডেটা সম্পাদনাযোগ্য নয়।" /></p>:<DataTable rows={(result.data||[]) as unknown as Record<string,unknown>[]} columns={[{key:spec.search,label:'Name / reference'},{key:entity==='parts'||entity==='homepage'?'active':'status',label:'State'},{key:'updated_at',label:'Updated (Asia/Dhaka)'}]} page={page} total={result.count??0} base={`/admin/${entity}`} query={q} filter={search.filter}/>}
 {search.edit==='new'?<ContentEditor key="new" entity={entity} record={null}/>:record&&!detailError?<><ContentEditor key={String(record.id)+String(record.updated_at)} entity={entity} record={record}/>{(entity==='vehicles'||entity==='showrooms')&&<ImageManager kind={entity==='vehicles'?'vehicle':'showroom'} target={String(record.id)} images={images} showroomImage={entity==='showrooms'?String(record.image||''):undefined}/>}</>:search.edit&&<p role="alert" className="mt-5"><T en="Record not found or required migration unavailable. Editing is disabled." bn="রেকর্ড পাওয়া যায়নি বা প্রয়োজনীয় মাইগ্রেশন অনুপলব্ধ। সম্পাদনা বন্ধ।" /></p>}
 </>;
}
