import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/server/authorization';
import { T } from '@/components/T';
export const dynamic='force-dynamic';
const NAV_BN:Record<string,string>={overview:'সারসংক্ষেপ',vehicles:'গাড়ি',showrooms:'শোরুম',parts:'পার্টস',auctions:'নিলাম',homepage:'হোমপেজ',inquiries:'অনুসন্ধান',portal:'পোর্টাল',users:'ব্যবহারকারী',audit:'অডিট',sync:'সিঙ্ক'};
export default async function AdminLayout({children}:{children:React.ReactNode}){
 try{await requireAdmin();}catch{redirect('/login?next=/admin');}
 return <div className="min-h-screen bg-canvas text-primary md:grid md:grid-cols-[190px_1fr]">
 <aside className="border-b border-subtle bg-surface p-4 md:border-r"><Link href="/admin" className="text-lg font-bold"><T en="KZ / Operations" bn="KZ / কার্যক্রম" /></Link><nav aria-label="Admin sections" className="mt-5 flex flex-wrap gap-2 md:flex-col">{(['overview','vehicles','showrooms','parts','auctions','homepage','inquiries','portal','users','audit','sync'] as const).map(s=><Link className="rounded-md px-3 py-2 text-sm capitalize hover:bg-elevated focus:ring-2 focus:ring-red-500" key={s} href={s==='overview'?'/admin':`/admin/${s}`}><T en={s} bn={NAV_BN[s]} /></Link>)}</nav><Link className="mt-5 block text-sm text-secondary" href="/"><T en="← Public site" bn="← পাবলিক সাইট" /></Link></aside>
 <div className="min-w-0 p-4 md:p-8">{children}</div></div>;
}
