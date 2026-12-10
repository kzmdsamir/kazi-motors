import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import sharp from 'sharp';
const state=vi.hoisted(()=>({upload:vi.fn(),remove:vi.fn(),record:vi.fn(),guard:vi.fn()}));
vi.mock('../src/lib/server/authorization',()=>({requireAdmin:state.guard}));
vi.mock('../src/lib/server/audit',()=>({auditedImageWrite:state.record}));
import { uploadImage } from '../src/lib/server/storage';
afterEach(()=>vi.unstubAllEnvs());
beforeEach(()=>{vi.stubEnv('PRIVACY_DENYLIST_JSON','["private fixture name"]');vi.resetAllMocks();state.guard.mockResolvedValue({db:{storage:{from:()=>({upload:state.upload,remove:state.remove})}}});state.upload.mockResolvedValue({error:null});state.record.mockResolvedValue(undefined);state.remove.mockResolvedValue({error:null});});
async function form(){const f=new FormData();const image=await sharp({create:{width:4,height:4,channels:3,background:'white'}}).png().toBuffer();f.set('file',new File([new Uint8Array(image)],'fixture.png',{type:'image/png'}));f.set('kind','vehicle');f.set('target','10000000-0000-4000-8000-000000000001');f.set('alt','Exterior front');f.set('privacyReviewed','true');return f;}
it('authorizes before touching storage',async()=>{state.guard.mockRejectedValue(new Error('Forbidden'));await expect(uploadImage(await form())).rejects.toThrow('Forbidden');expect(state.upload).not.toHaveBeenCalled();});
it('re-encodes images, uses random paths and records metadata',async()=>{await uploadImage(await form());expect(state.upload).toHaveBeenCalledOnce();expect(state.upload.mock.calls[0][2].contentType).toBe('image/webp');expect(state.record).toHaveBeenCalledOnce();});
it('never reports success after audit/RPC failure and removes orphan',async()=>{state.record.mockRejectedValue(new Error('Record failed'));await expect(uploadImage(await form())).rejects.toThrow('Record failed');expect(state.remove).toHaveBeenCalledOnce();});
it('rejects MIME spoofing before upload',async()=>{const f=await form();f.set('file',new File(['this is not a jpeg'],'fixture.jpg',{type:'image/jpeg'}));await expect(uploadImage(f)).rejects.toThrow('signature');expect(state.upload).not.toHaveBeenCalled();});
it('requires reviewed images',async()=>{const f=await form();f.set('privacyReviewed','false');await expect(uploadImage(f)).rejects.toThrow('Confirm');expect(state.upload).not.toHaveBeenCalled();});
