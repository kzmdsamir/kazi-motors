import { CONTENT, type Entity, type Field } from '../admin-config';
import { publicText, uuid } from './validation';
export function parseContent(entity:Entity, form:FormData) {
 const result:Record<string,unknown>={};
 for(const field of CONTENT[entity].fields as Field[]) {
  const raw=form.get(field.key); const text=typeof raw==='string'?raw.trim():'';
  if(field.key==='highlights'){const lines=text.split('\n').map(s=>s.trim()).filter(Boolean);if(lines.length>20)throw new Error('Maximum 20 highlights');result.highlights=lines.map(line=>publicText(line,180));continue;}
  if(field.type==='checkbox'){result[field.key]=raw==='on';continue;}
  if(!text){if(field.required)throw new Error(`${field.label} is required`);result[field.key]=null;continue;}
  if(field.key==='fits') {
   const models=[...new Set(text.split(',').map(s=>s.trim()))];
   if(models.some(m=>!['Axio','Premio','Allion','Corolla','Noah','Hiace'].includes(m)))throw new Error('Invalid model fitment');
   result.fits=models;continue;
  }
  if(field.type==='number') {const n=Number(text);if(!Number.isSafeInteger(n)||n<0||n>1_000_000_000)throw new Error('Invalid numeric value');if(['year','reg_year'].includes(field.key)&&(n<1900||n>new Date().getUTCFullYear()+1))throw new Error('Invalid year');result[field.key]=n;continue;}
  if(field.type==='date'){if(!/^\d{4}-\d{2}-\d{2}$/.test(text)||new Date(text).toISOString().slice(0,10)!==text)throw new Error('Invalid date');result[field.key]=text;continue;}
  if(field.type==='select'){if(!field.options?.includes(text))throw new Error('Invalid selection');result[field.key]=text;continue;}
  if(field.key==='showroom_id'){result[field.key]=uuid(text);continue;}
  if(['slug','id'].includes(field.key)){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)||text.length>120)throw new Error('Invalid slug or ID');result[field.key]=text;continue;}
  if(field.private){if(text.length>500||/[<>\x00-\x1f]/.test(text))throw new Error('Invalid private contact field');result[field.key]=text;continue;}
  result[field.key]=publicText(text,field.type==='textarea'?3000:180);
 }
 if(entity==='vehicles') {
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  if(typeof result.tax_token_valid_to==='string')result.tax_token_expired=result.tax_token_valid_to<today;
  if(typeof result.papers==='string'&&/all updated/i.test(result.papers)&&['fitness_valid_to','tax_token_valid_to','cng_valid_to'].some(k=>typeof result[k]!=='string'||String(result[k])<today))throw new Error('Verify all expiry dates before claiming papers all updated. Otherwise state only known facts.');
 }
 return result;
}
