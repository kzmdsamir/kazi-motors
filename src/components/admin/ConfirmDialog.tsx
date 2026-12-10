'use client';
import { useRef, useState } from 'react';
export function ConfirmDialog({label,description,onConfirm}:{label:string;description:string;onConfirm:()=>Promise<void>}){
 const ref=useRef<HTMLDialogElement>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 return <><button type="button" className="rounded-md border border-amber-700 px-3 py-2 text-sm text-amber-400" onClick={()=>ref.current?.showModal()}>{label}</button>
 <dialog ref={ref} className="max-w-sm rounded-lg border border-subtle bg-elevated p-6 text-primary backdrop:bg-black/70"><h2 className="text-lg font-bold">Confirm {label.toLowerCase()}</h2><p className="my-4 text-sm">{description}</p><div className="flex gap-3"><button disabled={busy} className="rounded bg-red-600 px-4 py-2 text-white disabled:opacity-50" onClick={async()=>{setBusy(true);setError('');try{await onConfirm();ref.current?.close();}catch{setError('Operation failed. Please retry.');}finally{setBusy(false);}}}>{busy?'Working…':'Confirm'}</button><button disabled={busy} className="rounded border px-4 py-2" onClick={()=>ref.current?.close()}>Cancel</button></div><p role="status" className="mt-3 text-sm">{error}</p></dialog></>;
}
