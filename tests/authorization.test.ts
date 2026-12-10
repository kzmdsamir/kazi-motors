import {it,expect,vi,afterEach} from 'vitest';
const state=vi.hoisted(()=>({client:null as unknown}));
vi.mock('../src/lib/supabase/server',()=>({createClient:async()=>state.client}));
import { requireAdmin } from '../src/lib/server/authorization';
afterEach(()=>{state.client=null;});
function client(role:string,suspended=false){return {auth:{getUser:async()=>({data:{user:{id:'fixture-user'}},error:null})},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{role,suspended},error:null})})})})};}
it('fails closed when unconfigured',async()=>{await expect(requireAdmin()).rejects.toThrow('Service unavailable');});
it('denies ordinary buyers',async()=>{state.client=client('Buyer');await expect(requireAdmin()).rejects.toThrow('Forbidden');});
it('denies suspended administrators',async()=>{state.client=client('Administrator',true);await expect(requireAdmin()).rejects.toThrow('Forbidden');});
it('accepts active administrators',async()=>{state.client=client('Administrator');await expect(requireAdmin()).resolves.toHaveProperty('user.id','fixture-user');});
it('denies expired sessions',async()=>{state.client={auth:{getUser:async()=>({data:{user:null},error:null})}};await expect(requireAdmin()).rejects.toThrow('Unauthorized');});
