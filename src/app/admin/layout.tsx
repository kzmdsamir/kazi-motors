import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/server/authorization';
export const dynamic='force-dynamic';
export default async function AdminLayout({children}:{children:React.ReactNode}){
 try{await requireAdmin();}catch{redirect('/login?next=/admin');}
 return <div className="min-h-screen bg-canvas text-primary md:grid md:grid-cols-[190px_1fr]">
 <aside className="border-b border-subtle bg-surface p-4 md:border-r"><Link href="/admin" className="text-lg font-bold">KZ / Operations</Link><nav aria-label="Admin sections" className="mt-5 flex flex-wrap gap-2 md:flex-col">{['overview','vehicles','showrooms','parts','auctions','homepage','inquiries','portal','users','audit','sync'].map(s=><Link className="rounded-md px-3 py-2 text-sm capitalize hover:bg-elevated focus:ring-2 focus:ring-red-500" key={s} href={s==='overview'?'/admin':`/admin/${s}`}>{s}</Link>)}</nav><Link className="mt-5 block text-sm text-secondary" href="/">← Public site</Link></aside>
 <div className="min-w-0 p-4 md:p-8">{children}</div></div>;
}
