import 'server-only';
import { createClient } from '@supabase/supabase-js';
export async function getAnnouncement(slot='announcement'){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!url||!key)return null;
 try{const db=createClient(url,key,{auth:{persistSession:false}});const {data,error}=await db.from('homepage_content').select('title,body,title_bn,body_bn').eq('slot',slot).eq('active',true).maybeSingle();if(error||!data||Object.values(data).some(v=>typeof v!=='string'||!v))return null;return data as {title:string;body:string;title_bn:string;body_bn:string};}catch{return null;}
}
