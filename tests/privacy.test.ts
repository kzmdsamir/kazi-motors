import { describe,it,expect,vi,afterEach,beforeEach } from 'vitest';
import fs from 'node:fs';
import { publicVehicle,publicShowroom } from '../src/lib/public-data';
import { PARTS,CATEGORIES } from '../src/data/products';
import { getVehicles,getShowrooms,getVehiclesAsync,getShowroomsAsync } from '../src/lib/data';
import { publicText,imageInput,uuid } from '../src/lib/server/validation';
const migration=fs.readFileSync('supabase/migrations/0004_backend_foundations.sql','utf8');
beforeEach(()=>vi.stubEnv('PRIVACY_DENYLIST_JSON','["private fixture name"]'));
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe('public privacy contract',()=>{
 it('preserves real inventory and photos without private keys',()=>{
  expect(getVehicles()).toHaveLength(2);expect(getShowrooms()).toHaveLength(140);
  expect(getVehicles().flatMap(v=>v.photos)).toHaveLength(9);
  const forbidden=['regNo','reg_no','phone','address','notes','owner_id','source_spreadsheet_id','floor_price'];
  for(const row of [...getVehicles(),...getShowrooms()]) for(const key of forbidden) expect(row).not.toHaveProperty(key);
 });
 it('strips injected private fields, including nested photo metadata',()=>{
  const v={...getVehicles()[0],reg_no:'private-fixture',owner_id:'fixture',photos:[{...getVehicles()[0].photos[0],private_note:'fixture'}]};
  expect(publicVehicle(v)).not.toHaveProperty('reg_no');expect(publicVehicle(v)).not.toHaveProperty('owner_id');expect(publicVehicle(v).photos[0]).not.toHaveProperty('private_note');
  expect(publicShowroom({...getShowrooms()[0],phone:'fixture',address:'fixture'} as never)).not.toHaveProperty('phone');
 });
 it('uses local fallback without environment',async()=>{
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','');
  expect(await getVehiclesAsync()).toEqual(getVehicles());expect(await getShowroomsAsync()).toEqual(getShowrooms());
 });
 it('uses local fallback on network rejection',async()=>{
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://example.invalid');vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','test-public-key');
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('unreachable')));
  expect(await getVehiclesAsync()).toEqual(getVehicles());expect(await getShowroomsAsync()).toEqual(getShowrooms());
 });
 it('seeds exact typed catalogue with no prices or stock',()=>{
  expect(PARTS).toHaveLength(32);expect(CATEGORIES).toHaveLength(11);
  expect(PARTS.flatMap(p=>p.fits)).toHaveLength(128);
  const q=(s:string)=>"'"+s.replaceAll("'","''")+"'";
  for(const p of PARTS){expect(migration).toContain(`values(${q(p.id)},${q(p.category)},${q(p.en)},${q(p.bn)})`);for(const m of p.fits)expect(migration).toContain(`values(${q(p.id)},${q(m)})`);}
 });
 it('does not generate destructive image reseeds',()=>{
  const generator=fs.readFileSync('scripts/generate-seed.py','utf8');
  expect(generator).not.toMatch(/delete from/i);expect(generator).toContain('on conflict do nothing');
 });
 it('queries only safe vehicle/showroom views',()=>{
  const data=fs.readFileSync('src/lib/data.ts','utf8');
  expect(data).not.toMatch(/\.from\("(?:vehicles|showrooms|vehicle_images)"\)/);
  expect(fs.readFileSync('src/app/cars/[slug]/page.tsx','utf8')).not.toContain('vehicle.regNo');
 });
});
describe('write validation',()=>{
 it.each(['',null,42,'<script>','Example Metro chassis: ABC','Dhaka Metro-G private','01800000000','ABC12-1234567'])('rejects unsafe public text %s',(v)=>expect(()=>publicText(v)).toThrow());
 it('rejects owner-configured names without literal source denylist',()=>expect(()=>publicText('Private fixture name')).toThrow());
 it('fails closed with missing privacy configuration',()=>{vi.stubEnv('PRIVACY_DENYLIST_JSON','');expect(()=>publicText('Exterior front')).toThrow('configuration');});
 it('accepts real public captions and Bangla',()=>{expect(publicText('Exterior front')).toBe('Exterior front');expect(publicText('ইঞ্জিন')).toBe('ইঞ্জিন');});
 it('requires privacy review and rejects SVG/oversized uploads',()=>{
  expect(()=>imageInput(new File(['image'],'x.svg',{type:'image/svg+xml'}),'Front',true)).toThrow();
  expect(()=>imageInput(new File(['a'.repeat(20)],'x.jpg',{type:'image/jpeg'}),'Front',false)).toThrow();
 });
 it('rejects malformed target IDs',()=>expect(()=>uuid('../vehicle')).toThrow());
});
