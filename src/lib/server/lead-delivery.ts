import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
export function deliveryUrl(){
 const raw=process.env.N8N_INQUIRY_WEBHOOK_URL;if(!raw)return null;
 const url=new URL(raw);
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.hostname==='localhost'||/^(?:\d+\.|\[|127\.|10\.|192\.168\.|169\.254\.)/.test(url.hostname)||url.hostname.endsWith('.local'))throw new Error('Webhook configuration invalid');
 return url.href;
}
/** At-least-once delivery. Receiver MUST deduplicate event_id. Never log bodies or URL. */
export async function deliverPending(db:SupabaseClient,limit=5){
 const url=deliveryUrl();if(!url)return {configured:false,delivered:0,failed:0};
 const {data:jobs,error}=await db.rpc('claim_inquiry_deliveries',{p_limit:limit});if(error)throw new Error('Outbox unavailable');
 let delivered=0,failed=0;
 for(const job of jobs||[]){
  let success=false;
  try{
   let car=job.kind;
   if(job.vehicle_id){const r=await db.from('vehicles').select('year,make,model').eq('id',job.vehicle_id).single();if(r.error)throw new Error('Listing unavailable');car=`${r.data.year} ${r.data.make} ${r.data.model}`;}
   const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json','Idempotency-Key':job.id,...(process.env.N8N_INQUIRY_WEBHOOK_TOKEN?{Authorization:`Bearer ${process.env.N8N_INQUIRY_WEBHOOK_TOKEN}`}:{})},body:JSON.stringify({event_id:job.id,inquiry_id:job.inquiry_id,buyer_name:job.buyer_name,buyer_phone:job.buyer_phone,car,source:'kz-website',notes:job.message,kind:job.kind,vehicle_id:job.vehicle_id,showroom_id:job.showroom_id,part_id:job.part_id})});
   success=response.ok;await response.body?.cancel();
  }catch{/* Sanitized outcome only. No response body, credentials or contact details logged. */}
  const finished=await db.rpc('finish_inquiry_delivery',{p_id:job.id,p_lease:job.lease_token,p_success:success});
  if(finished.error)throw new Error('Delivery outcome not persisted; lease will retry');
  if(success)delivered++;else failed++;
 }
 return {configured:true,delivered,failed};
}
