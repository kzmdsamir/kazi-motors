import { NextResponse } from 'next/server';
import { serviceClient } from '@/lib/server/service';
import { parseInquiry,inquiryHash } from '@/lib/server/inquiries';
import { deliverPending } from '@/lib/server/lead-delivery';
export const runtime='nodejs';
export async function POST(request:Request){
 const origin=request.headers.get('origin');if(!origin||origin!==new URL(request.url).origin)return NextResponse.json({error:'Invalid request origin'},{status:403});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'JSON required'},{status:415});
 let raw:unknown;
 try{const reader=request.body?.getReader();if(!reader)throw new Error();let body='',size=0;const decoder=new TextDecoder();while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>8192){await reader.cancel();return NextResponse.json({error:'Request too large'},{status:413});}body+=decoder.decode(r.value,{stream:true});}raw=JSON.parse(body+decoder.decode());}catch{return NextResponse.json({error:'Invalid request'},{status:400});}
 // Honeypot is not saved and never generates a fake success.
 if(raw&&typeof raw==='object'&&'website'in raw&&(raw as {website:unknown}).website)return NextResponse.json({error:'Unable to accept this request'},{status:400});
 let input;try{input=parseInquiry(raw);}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Invalid inquiry'},{status:400});}
 try{
  const db=serviceClient();const secret=process.env.SUPABASE_SERVICE_ROLE_KEY!;
  // Vercel overwrites x-vercel-forwarded-for. Never trust arbitrary client XFF.
  const ip=process.env.VERCEL==='1'?request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim():null;
  if(process.env.VERCEL==='1'&&!ip)return NextResponse.json({error:'Inquiry service unavailable; please use WhatsApp'},{status:503});
  const {error}=await db.rpc('submit_inquiry',{p_submission:input.submission,p_kind:input.kind,p_reference:input.reference,p_name:input.name,p_phone:input.phone,p_message:input.message,p_ip_hash:inquiryHash(ip||'local-shared-bucket',secret),p_phone_hash:inquiryHash(input.phone,secret)});
  if(error)return NextResponse.json({error:error.message.includes('rate limited')?'Too many requests. Please wait 15 minutes or use WhatsApp.':'Could not save. The listing or inquiry service may be unavailable; please use WhatsApp.'},{status:error.message.includes('rate limited')?429:503,headers:{'Cache-Control':'no-store'}});
  // Durable save is authoritative; delivery failure must not lose the inquiry.
  try{await deliverPending(db,1);}catch{/* outbox remains retryable */}
  return NextResponse.json({ok:true,message:'Enquiry saved to our private inbox. For urgent help, message us on WhatsApp.'},{status:201,headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Inquiry service unavailable; please use WhatsApp.'},{status:503});}
}
