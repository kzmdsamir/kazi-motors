import { requireAdmin } from '@/lib/server/authorization';
import { SignOutButton } from './SignOutButton';
import Link from 'next/link';
export const metadata={title:'Operations | KZ MOTORS',robots:{index:false,follow:false}};
export default async function AdminPage(){
 const {db}=await requireAdmin();
 const specs=[['Vehicles','vehicles'],['Showrooms','showrooms'],['Parts','parts'],['Inquiries','inquiries'],['Profiles','profiles'],['Audit events','audit_logs'],['Delivery queue','inquiry_delivery_outbox'],['Sync runs','sheet_sync_runs']] as const;
 const counts=await Promise.all(specs.map(async([label,table])=>{const r=await db.from(table).select('id',{count:'exact',head:true});return {label,count:r.error?null:r.count};}));
 return <><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-red-500">Owner workspace</p><h1 className="mt-2 text-3xl font-bold">Operations overview</h1></div><SignOutButton/></div><p className="mt-3 text-sm text-secondary">Live database counts, including unpublished records. No fallback inventory can be edited here.</p><div className="my-6 grid grid-cols-2 gap-4 xl:grid-cols-4">{counts.map(c=><div className="rounded-lg border border-subtle bg-surface p-4" key={c.label}><div className="text-sm text-secondary">{c.label}</div><div className="mt-3 text-2xl font-bold tabular-nums">{c.count??'Unavailable'}</div></div>)}</div><div className="rounded-lg border border-subtle bg-surface p-5"><h2 className="text-xl font-bold">Safe operations</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-secondary"><li>Archive or unpublish instead of deleting.</li><li>Private showroom contacts never enter public views.</li><li>Review every photo; plates in photos are permitted.</li><li>Inquiries stay saved when alert delivery fails.</li></ul><Link className="mt-4 inline-block text-red-400 underline" href="/admin/inquiries">Open private inbox →</Link></div></>;
}
