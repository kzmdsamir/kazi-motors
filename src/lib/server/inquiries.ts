import { createHmac } from 'node:crypto';
export type InquiryInput={submission:string;kind:string;reference:string;name:string;phone:string;message:string;website:string};
export function parseInquiry(value:unknown):InquiryInput{
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid inquiry');
 const v=value as Record<string,unknown>;const s=(k:string)=>typeof v[k]==='string'?String(v[k]).trim():'';
 const result={submission:s('submission'),kind:s('kind'),reference:s('reference'),name:s('name'),phone:s('phone').replace(/[\s()+-]/g,''),message:s('message'),website:s('website')};
 if(result.phone.startsWith('01'))result.phone='88'+result.phone;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(result.submission)
 ||!['vehicle','showroom','part','sell','general'].includes(result.kind)||!/^8801[3-9]\d{8}$/.test(result.phone)
 ||result.name.length<1||result.name.length>100||result.message.length<10||result.message.length>3000
 ||/[<>\x00-\x08]/.test(result.message+result.name)
 ||(['vehicle','showroom','part'].includes(result.kind)&&(!/^[a-z0-9-]{1,160}$/.test(result.reference))))throw new Error('Check your name, Bangladesh phone number, message and listing.');
 return result;
}
export function inquiryHash(value:string,secret:string){return createHmac('sha256',secret).update(value).digest('hex');}
