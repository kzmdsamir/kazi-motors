import type { Metadata } from "next";
import Link from "next/link";
import { T } from "@/components/T";

export const metadata: Metadata = {
  title: "Privacy | KZ MOTORS",
  description:
    "How KZ MOTORS handles your information: staff authentication, private enquiries, essential storage and no advertising trackers. Your watchlist, compare list and parts enquiry list stay on your own device.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-primary">
        <T en="Privacy" bn="গোপনীয়তা" />
      </h1>
      <p className="mt-2 text-sm text-muted">
        <T en="Last updated: 10 December 2026 · KZ MOTORS, Dhaka, Bangladesh" bn="সর্বশেষ হালনাগাদ: ১০ ডিসেম্বর ২০২৬ · KZ MOTORS, ঢাকা, বাংলাদেশ" />
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-secondary sm:text-base">
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Accounts and essential storage</h2><p className="mt-2">KZ MOTORS provides staff and invited showroom sign-in through Supabase Auth using essential session cookies. Public browsing needs no account. We use no third-party analytics or advertising trackers. We do not run Facebook Pixel, Google Analytics, or any ad-tech script on this site.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">অ্যাকাউন্ট ও প্রয়োজনীয় সংরক্ষণ</h2><p className="mt-2">KZ MOTORS Supabase Auth দিয়ে কর্মী ও আমন্ত্রিত শোরুমের সাইন-ইন দেয়, প্রয়োজনীয় সেশন কুকি ব্যবহার করে। পাবলিক ব্রাউজিংয়ে অ্যাকাউন্ট লাগে না। আমরা কোনো থার্ড-পার্টি অ্যানালিটিক্স বা বিজ্ঞাপন ট্র্যাকার ব্যবহার করি না। এই সাইটে Facebook Pixel, Google Analytics বা কোনো অ্যাড-টেক স্ক্রিপ্ট চলে না।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">What stays on your device</h2><p className="mt-2">Your watchlist, compare list, parts enquiry list, theme and language choices are stored in your own browser&apos;s localStorage. They never leave your device and we cannot see them.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">আপনার ডিভাইসে যা থাকে</h2><p className="mt-2">আপনার ওয়াচলিস্ট, তুলনা তালিকা, যন্ত্রাংশের অনুরোধ তালিকা, থিম ও ভাষার পছন্দ আপনার ব্রাউজারের localStorage-এ থাকে। এগুলো আপনার ডিভাইস ছাড়ে না এবং আমরা দেখতে পাই না।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">What you send us on WhatsApp</h2><p className="mt-2">When you message us on WhatsApp — a car enquiry, a parts list, or a showroom listing request — you share whatever you choose to write in that message. We use it only to answer you and arrange the deal, viewing, or listing. We do not sell or share your messages with anyone else.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">WhatsApp-এ আপনি যা পাঠান</h2><p className="mt-2">আপনি যখন WhatsApp-এ বার্তা পাঠান — গাড়ির অনুসন্ধান, যন্ত্রাংশের তালিকা বা শোরুম তালিকাভুক্তের অনুরোধ — সেই বার্তায় আপনি যা লিখবেন তাই শেয়ার হয়। আমরা শুধু উত্তর দিতে ও চুক্তি, দেখাশোনা বা তালিকা নিশ্চিত করতে সেটি ব্যবহার করি। বার্তা আমরা কারো কাছে বিক্রি বা শেয়ার করি না।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Showroom directory data</h2><p className="mt-2">The showroom directory lists business names, sectors, types, Google ratings and opening hours compiled from public Google Maps listings (November 2026). We do not publish showroom phone numbers or street addresses — enquiries about any showroom go through KZ MOTORS on WhatsApp. If you run a showroom listed here and want a detail corrected or removed, message us on WhatsApp and we will fix it.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">শোরুম ডিরেক্টরির তথ্য</h2><p className="mt-2">শোরুম ডিরেক্টরিতে পাবলিক Google Maps তালিকা (নভেম্বর ২০২৬) থেকে সংকলিত ব্যবসার নাম, সেক্টর, ধরন, Google রেটিং ও খোলার সময় তালিকাভুক্ত। শোরুমের ফোন নম্বর বা ঠিকানা আমরা প্রকাশ করি না — যেকোনো শোরুম সম্পর্কে অনুসন্ধান KZ MOTORS-এর WhatsApp-এ যায়। এখানে তালিকাভুক্ত শোরুমের মালিক হলে কোনো তথ্য সংশোধন বা সরাতে চাইলে WhatsApp-এ বার্তা দিন — আমরা ঠিক করে দেব।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Contact</h2><p className="mt-2">Questions about this policy? Message KZ MOTORS on WhatsApp at +880 1625-222458, or see the{" "}<Link href="/terms" className="font-semibold text-crimson hover:underline">Terms</Link>.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">যোগাযোগ</h2><p className="mt-2">এই নীতি সম্পর্কে প্রশ্ন? WhatsApp-এ +880 1625-222458 নম্বরে KZ MOTORS-এ বার্তা দিন, অথবা{" "}<Link href="/terms" className="font-semibold text-crimson hover:underline">শর্তাবলি</Link> দেখুন।</p></>}
          />
        </section>
      </div>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary"><T en="Website enquiries" bn="ওয়েবসাইটের অনুরোধ" /></h2><p className="mt-3"><T en={<>Form submissions store your name, Bangladesh phone, message and listing reference privately in Supabase so authorized KZ MOTORS staff and, for showroom-routed enquiries, the invited owner/staff of that showroom can respond. Showroom membership and invitation changes are audited. Private showroom phone/address remain accessible only to authorized operators and that showroom’s members, never public. Operational alerts may be delivered through the owner-approved n8n workflow and Telegram. Failed alerts remain in a private retry queue; delivery is not guaranteed. Short-window IP/phone rate limits use keyed hashes, not analytics. Requests and audit records remain until reviewed under the owner’s retention process; no automatic deletion period is promised. Ask KZ MOTORS on WhatsApp for access, correction or deletion. We do not collect online payments.</>} bn={<>ফর্ম জমা দিলে আপনার নাম, বাংলাদেশি ফোন, বার্তা ও তালিকার রেফারেন্স Supabase-এ ব্যক্তিগতভাবে সংরক্ষিত হয় যাতে অনুমোদিত KZ MOTORS কর্মী এবং শোরুম-নির্ভর অনুসন্ধানে সংশ্লিষ্ট শোরুমের আমন্ত্রিত মালিক/কর্মী উত্তর দিতে পারেন। শোরুম সদস্যপদ ও আমন্ত্রণ পরিবর্তন অডিট হয়। শোরুমের ব্যক্তিগত ফোন/ঠিকানা শুধু অনুমোদিত অপারেটর ও সেই শোরুমের সদস্যদের জন্য দৃশ্যমান, কখনো পাবলিক নয়। প্রচালন সতর্কবার্তা মালিক-অনুমোদিত n8n ওয়ার্কফ্লো ও Telegram-এ যেতে পারে। ব্যর্থ বার্তা ব্যক্তিগত রিট্রাই কিউতে থাকে; ডেলিভারি নিশ্চিত নয়। স্বল্প-সময়ের IP/ফোন হার সীমা কী-সহ হ্যাশ ব্যবহার করে, অ্যানালিটিক্স নয়। অনুরোধ ও অডিট রেকর্ড মালিকের রিটেনশন প্রক্রিয়ায় পর্যালোচনা না হওয়া পর্যন্ত থাকে; স্বয়ংক্রিয় মুছে ফেলার সময়সীমা দেওয়া হয় না। প্রবেশ, সংশোধন বা মুছে ফেলার জন্য WhatsApp-এ KZ MOTORS-কে জিজ্ঞাসা করুন। আমরা অনলাইন পেমেন্ট সংগ্রহ করি না।</>} /></p><p className="mt-3"><T en={<><strong>Auction bids:</strong> bidding requires a signed-in account. Your bid amounts and times are shown publicly without your identity; reserve prices and bidder identities are never published. Auction winners settle with KZ MOTORS on WhatsApp — no online payment is taken. Sellers and platform operators cannot bid on their own lots.</>} bn={<><strong>নিলামের বিড:</strong> নিলামে অংশ নিতে সাইন-ইন অ্যাকাউন্ট লাগবে। আপনার বিডের পরিমাণ ও সময় প্রকাশিত হয়, কিন্তু পরিচয় নয়; রিজার্ভ মূল্য ও বিডারের পরিচয় কখনো প্রকাশিত হয় না। নিলামের সেটেলমেন্ট KZ MOTORS-এর WhatsApp-এ; অনলাইন পেমেন্ট নেই।</>} /></p><p className="mt-3"><T en={<>Your name, phone and message are stored privately to respond. Authorized KZ MOTORS staff and the invited owner/staff of the related showroom can see them. Private operational alerts may be sent. No online payment. Contact us on WhatsApp to correct or delete your details.</>} bn={<>উত্তর দেওয়ার জন্য আপনার নাম, মোবাইল নম্বর ও বার্তা ব্যক্তিগতভাবে সংরক্ষণ করা হয়। অনুমোদিত KZ MOTORS কর্মী এবং সংশ্লিষ্ট শোরুমের আমন্ত্রিত মালিক/কর্মীরা দেখতে পারেন। ব্যক্তিগত সতর্কবার্তা পাঠানো হতে পারে। অনলাইন পেমেন্ট নেই। তথ্য সংশোধন বা মুছতে WhatsApp-এ যোগাযোগ করুন।</>} /></p></section>
    </main>
  );
}
