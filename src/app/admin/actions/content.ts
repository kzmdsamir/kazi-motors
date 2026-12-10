'use server';
import { requireAdmin } from '@/lib/server/authorization';
import { isEntity } from '@/lib/admin-config';
import { parseContent } from '@/lib/server/admin-validation';
import { revalidatePath } from 'next/cache';
export type ActionResult={ok:boolean;message:string;id?:string};
export async function saveContent(entity:string,form:FormData):Promise<ActionResult>{
 try {
  if(!isEntity(entity))throw new Error('Unknown section');
  const {db}=await requireAdmin();const data=parseContent(entity,form);
  const id=String(form.get('_id')||'')||null;const version=String(form.get('_version')||'')||null;
  const {data: saved,error}=await db.rpc('admin_save_content',{p_entity:entity,p_id:id,p_version:version,p_data:data});
  if(error) return {ok:false,message:error.code==='23505'?'That slug or ID already exists.':error.message.includes('conflict')?'Another edit changed this record. Reload before saving.':'Save failed. Check migration 0005, permissions and required fields.'};
  revalidatePath('/','layout');return {ok:true,message:'Saved and audit recorded.',id:String(saved)};
 }catch(e){return {ok:false,message:e instanceof Error?e.message:'Save failed'};}
}
export async function archiveContent(entity:string,id:string,version:string):Promise<ActionResult>{
 try{if(!isEntity(entity))throw new Error('Unknown section');const {db}=await requireAdmin();
 const {error}=await db.rpc('admin_archive_content',{p_entity:entity,p_id:id,p_version:version});
 if(error)return {ok:false,message:'Archive failed or record changed. Reload and retry.'};
 revalidatePath('/','layout');return {ok:true,message:'Archived / hidden. No record deleted.'};
 }catch{return {ok:false,message:'Unable to archive this record.'};}
}
