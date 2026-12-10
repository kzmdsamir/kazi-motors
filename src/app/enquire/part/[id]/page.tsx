import { getPartsAsync } from '@/lib/data';
import { InquiryForm } from '@/components/inquiries/InquiryForm';
import { notFound } from 'next/navigation';
export default async function PartInquiry({params}:{params:Promise<{id:string}>}){const {id}=await params;const part=(await getPartsAsync()).find(p=>p.id===id);if(!part)notFound();return <div className="mx-auto max-w-3xl px-4 py-8"><h1 className="text-2xl font-bold">{part.en} / {part.bn}</h1><p className="mt-3 text-secondary">Price on request · মূল্য জানতে যোগাযোগ করুন</p><InquiryForm kind="part" reference={part.id}/></div>;}
