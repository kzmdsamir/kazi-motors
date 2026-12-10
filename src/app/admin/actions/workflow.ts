'use server';
import { requireAdmin } from '@/lib/server/authorization';
import { uuid } from '@/lib/server/validation';
import { ROLES } from '@/lib/admin-config';
import { deliverPending } from '@/lib/server/lead-delivery';
import { revalidatePath } from 'next/cache';
import type { ActionResult } from './content';
export async function setInquiryStatus(form:FormData):Promise<ActionResult>{
 try{const {db}=await requireAdmin();const status=String(form.get('status'));if(!['new','contacted','viewing','closed'].includes(status))throw new Error();
 const {error}=await db.rpc('admin_inquiry_status',{p_id:uuid(form.get('id')),p_status:status,p_version:form.get('version')});if(error)throw new Error();revalidatePath('/admin/inquiries');return {ok:true,message:'Workflow saved and audited.'};}catch{return {ok:false,message:'Update failed. Reload to check permissions or conflicting edits.'};}
}
export async function updateUser(form:FormData):Promise<ActionResult>{
 try{const {db}=await requireAdmin();const role=String(form.get('role'));if(!(ROLES as readonly string[]).includes(role))throw new Error();
 const {error}=await db.rpc('admin_update_user',{p_id:uuid(form.get('id')),p_role:role,p_suspended:form.get('suspended')==='on',p_version:form.get('version')});if(error)throw new Error();revalidatePath('/admin/users');return {ok:true,message:'Profile permissions saved and audited.'};}catch{return {ok:false,message:'Only a Super Administrator can change another profile. Reload for conflicts. The last active Super Administrator is protected.'};}
}
export async function processDeliveries():Promise<ActionResult>{
 try{const {db}=await requireAdmin();const r=await deliverPending(db);if(!r.configured)return {ok:false,message:'Delivery is not configured. Inquiries remain saved. Owner must approve/configure the webhook contract.'};revalidatePath('/admin/inquiries');return {ok:true,message:`Delivered ${r.delivered}; failed ${r.failed}. Failed entries remain retryable.`};}catch{return {ok:false,message:'Delivery unavailable. Saved inquiries remain in the inbox.'};}
}
export async function retryDelivery(id:string):Promise<ActionResult>{
 try{const {db}=await requireAdmin();const {error}=await db.rpc('admin_retry_inquiry_delivery',{p_id:uuid(id)});if(error)throw new Error();revalidatePath('/admin/inquiries');return {ok:true,message:'Retry queued. Process deliveries to send.'};}catch{return {ok:false,message:'Only failed deliveries can be retried.'};}
}
export async function updateImage(form:FormData):Promise<ActionResult>{
 try{const {db}=await requireAdmin();const id=uuid(form.get('id'));const { publicText }=await import('@/lib/server/validation');const alt=publicText(form.get('alt'),180);const category=String(form.get('category'));const order=Number(form.get('sort_order'));
 if(!['exterior','interior'].includes(category)||!Number.isSafeInteger(order)||order<0||order>1000)throw new Error();
 const {error}=await db.rpc('admin_image_metadata',{p_id:id,p_alt:alt,p_category:category,p_order:order,p_active:form.get('active')==='on',p_version:form.get('version')});if(error)throw new Error();revalidatePath('/','layout');return {ok:true,message:'Image metadata saved and audited. Storage object not deleted.'};}catch{return {ok:false,message:'Image metadata could not be saved. Reload and check alt text/privacy configuration.'};}
}
