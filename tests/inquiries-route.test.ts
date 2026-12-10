import {it,expect,vi,beforeEach,afterEach} from 'vitest';
const state=vi.hoisted(()=>({rpc:vi.fn(),delivery:vi.fn()}));
vi.mock('../src/lib/server/service',()=>({serviceClient:()=>({rpc:state.rpc})}));
vi.mock('../src/lib/server/lead-delivery',()=>({deliverPending:state.delivery}));
import {POST} from '../src/app/api/inquiries/route';
const body={submission:'20000000-0000-4000-8000-000000000001',kind:'sell',reference:'',name:'Local fixture',phone:'01700000000',message:'Local browser test only.',website:''};
function request(origin='https://fixture.invalid',payload=body){return new Request('https://fixture.invalid/api/inquiries',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(payload)});}
beforeEach(()=>{vi.resetAllMocks();vi.stubEnv('VERCEL','');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','local-test-only-not-a-real-key');state.rpc.mockResolvedValue({data:'fixture',error:null});state.delivery.mockResolvedValue({configured:false});});afterEach(()=>vi.unstubAllEnvs());
it('rejects cross-origin requests before storage',async()=>{expect((await POST(request('https://other.invalid'))).status).toBe(403);expect(state.rpc).not.toHaveBeenCalled();});
it('rejects honeypots without a fake success',async()=>{expect((await POST(request(undefined,{...body,website:'bot'}))).status).toBe(400);expect(state.rpc).not.toHaveBeenCalled();});
it('reports persisted success even when delivery fails, without echoing contacts',async()=>{state.delivery.mockRejectedValue(new Error('fixture failure'));const r=await POST(request());expect(r.status).toBe(201);const text=await r.text();expect(text).not.toContain(body.name);expect(text).not.toContain(body.phone);});
it('returns a real error when database save fails',async()=>{state.rpc.mockResolvedValue({error:{message:'missing function'}});expect((await POST(request())).status).toBe(503);});
it('returns 429 when the atomic rate limit rejects',async()=>{state.rpc.mockResolvedValue({error:{message:'rate limited'}});expect((await POST(request())).status).toBe(429);});
it('rejects oversized body',async()=>{const r=await POST(request(undefined,{...body,message:'a'.repeat(9000)}));expect(r.status).toBe(413);expect(state.rpc).not.toHaveBeenCalled();});
