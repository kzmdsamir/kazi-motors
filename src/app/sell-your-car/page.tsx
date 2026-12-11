import { InquiryForm } from '@/components/inquiries/InquiryForm';
import { T } from '@/components/T';
export const metadata = {
  title: "Sell your car | KZ MOTORS",
  description:
    "Tell KZ MOTORS about your car — model, year and area. WhatsApp follow-up, honest paperwork review, no chassis or registration documents needed up front.",
  alternates: { canonical: "/sell-your-car" },
};
export default function SellPage(){return <div className="mx-auto max-w-3xl px-4 py-8"><h1 className="text-3xl font-bold"><T en="Sell your car" bn="আপনার গাড়ি বিক্রি করুন" /></h1><p className="mt-3 text-secondary"><T en="Tell us the model, year and area. Do not include chassis/engine numbers, registration documents or someone else’s personal details." bn="মডেল, বছর ও এলাকা জানান। চেসিস/ইঞ্জিন নম্বর, নিবন্ধন কাগজ বা অন্য কারো ব্যক্তিগত তথ্য দেবেন না।" /></p><InquiryForm kind="sell"/></div>;}
