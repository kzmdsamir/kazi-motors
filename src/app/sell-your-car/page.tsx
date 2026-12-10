import { InquiryForm } from '@/components/inquiries/InquiryForm';
export const metadata={title:'Sell your car | KZ MOTORS'};
export default function SellPage(){return <div className="mx-auto max-w-3xl px-4 py-8"><h1 className="text-3xl font-bold">Sell your car / আপনার গাড়ি বিক্রি করুন</h1><p className="mt-3 text-secondary">Tell us the model, year and area. Do not include chassis/engine numbers, registration documents or someone else’s personal details.</p><InquiryForm kind="sell"/></div>;}
