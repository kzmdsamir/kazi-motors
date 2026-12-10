'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONTENT,type Entity,type Field } from '@/lib/admin-config';
import { saveContent,archiveContent } from '@/app/admin/actions/content';
import { ConfirmDialog } from './ConfirmDialog';
export function ContentEditor({entity,record}:{entity:Entity;record:Record<string,unknown>|null}){
 const [pendingForm,setPendingForm]=useState<FormData|null>(null);
 const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);const router=useRouter();
 const runSave=async(data:FormData)=>{setBusy(true);setMessage('');try{const r=await saveContent(entity,data);setMessage(r.message);if(r.ok){router.replace(`/admin/${entity}?edit=${encodeURIComponent(r.id!)}`);router.refresh();}}catch{setMessage('Save failed. Please retry.');}finally{setBusy(false);}};
 const fields=CONTENT[entity].fields as Field[];
 const initial=(f:Field)=>f.key==='highlights'&&Array.isArray(record?.highlights)?record.highlights.join('\n'):f.type==='date'&&record?.[f.key]&&!Number.isNaN(new Date(String(record[f.key])).getTime())?new Date(String(record[f.key])).toISOString().slice(0,10):String(record?.[f.key]??'');
 const inputClass='mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2 text-primary';
 return <section className="mt-8 rounded-lg border border-subtle bg-surface p-5"><h2 className="text-xl font-bold">{record?'Edit record':'Create record'}</h2><p className="mt-2 text-sm text-secondary">All saves are validated and audited. Blank means unknown. Private fields stay in admin only.</p>
 <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={async e=>{e.preventDefault();const data=new FormData(e.currentTarget);const old=record?.status;const visibilityChange=record&&((old==='published'&&data.get('status')!=='published')||(['listed','verified'].includes(String(old))&&data.get('status')==='suspended')||(record.active===true&&!data.has('active')));if(visibilityChange){setPendingForm(data);setMessage('Confirm the visibility change below before saving.');return;}await runSave(data);}}>
 <input type="hidden" name="_id" value={String(record?.id??'')}/><input type="hidden" name="_version" value={String(record?.updated_at??'')}/>
 {fields.map(f=><label className="block text-sm" key={f.key}>{f.label}{f.required?' *':''}{f.type==='checkbox'?<input className="ml-3 accent-red-600" name={f.key} type="checkbox" defaultChecked={record?record[f.key]===true:f.key==='active'}/>:f.type==='select'?<select className={inputClass} name={f.key} defaultValue={String(record?.[f.key]??f.options?.[0]??'')}>{f.options?.map(o=><option key={o} value={o}>{o}</option>)}</select>:f.type==='textarea'?<textarea className={inputClass} name={f.key} maxLength={3000} rows={4} required={f.required} defaultValue={initial(f)}/>:<input className={inputClass} name={f.key} type={f.type||'text'} maxLength={500} min={f.type==='number'?0:undefined} required={f.required} readOnly={entity==='parts'&&f.key==='id'&&!!record} defaultValue={initial(f)}/>}</label>)}
 <div className="flex flex-wrap gap-4 md:col-span-2"><button disabled={busy} className="rounded-md bg-red-600 px-5 py-2 font-bold text-white disabled:opacity-50">{busy?'Saving…':'Save record'}</button>{record&&<ConfirmDialog label="Archive / hide" description="This hides the record from public listings. No production data is deleted." onConfirm={async()=>{const r=await archiveContent(entity,String(record.id),String(record.updated_at));setMessage(r.message);if(r.ok)router.refresh();}}/>}</div><p role="status" className="text-sm md:col-span-2">{message}</p>
 </form>{pendingForm&&<div className="mt-4"><ConfirmDialog label="Apply visibility change" description="This changes public availability. No record will be deleted." onConfirm={async()=>{await runSave(pendingForm);setPendingForm(null);}}/></div>}</section>;
}
