import type { Metadata } from "next";
import Link from "next/link";
import { T } from "@/components/T";

export const metadata: Metadata = {
  title: "Terms | KZ MOTORS",
  description:
    "Terms for using the KZ MOTORS marketplace: listings are as described, papers status is stated honestly, prices are confirmed on enquiry, and no payment is ever taken on this site.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-primary">
        <T en="Terms" bn="শর্তাবলি" />
      </h1>
      <p className="mt-2 text-sm text-muted">
        <T en="Last updated: 10 December 2026 · KZ MOTORS, Dhaka, Bangladesh" bn="সর্বশেষ হালনাগাদ: ১০ ডিসেম্বর ২০২৬ · KZ MOTORS, ঢাকা, বাংলাদেশ" />
      </p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-secondary sm:text-base">
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">What this site is</h2><p className="mt-2">KZ MOTORS is a car marketplace and parts enquiry service in Dhaka, Bangladesh. Listings describe real cars and real showrooms. There is no online checkout and no payment is ever taken on this site — deals, viewings and payments are arranged directly with us on WhatsApp.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">এই সাইট কী</h2><p className="mt-2">KZ MOTORS ঢাকা, বাংলাদেশের গাড়ির মার্কেটপ্লেস ও যন্ত্রাংশের অনুসন্ধান সেবা। তালিকায় বাস্তব গাড়ি ও বাস্তব শোরুম বর্ণিত হয়। এখানে অনলাইন চেকআউট নেই এবং কোনো অর্থ গ্রহণ করা হয় না — চুক্তি, দেখাশোনা ও পেমেন্ট সরাসরি আমাদের সাথে WhatsApp-এ নিশ্চিত হয়।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Listings and papers</h2><p className="mt-2">Every car listing states its papers status — fitness and tax token dates — as recorded. Anything expired is flagged on the listing. Specifications are given as recorded; where a detail is not known (for example mileage or transmission), the listing says &ldquo;Not stated&rdquo; rather than guessing. Always inspect a car and verify its papers in person before paying.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">তালিকা ও কাগজপত্র</h2><p className="mt-2">প্রতিটি গাড়ির তালিকায় কাগজপত্রের অবস্থা — ফিটনেস ও ট্যাক্স টোকেনের তারিখ — যেমন রেকর্ড করা তেমনই দেওয়া হয়। যা মেয়াদোত্তীর্ণ তা তালিকায় চিহ্নিত থাকে। স্পেকিফিকেশন রেকর্ড অনুযায়ী দেওয়া হয়; কোনো তথ্য অজানা হলে (যেমন মাইলেজ বা ট্রান্সমিশন) অনুমান না করে &ldquo;উল্লেখ নেই&rdquo; লেখা হয়। পরিশোধের আগে সবসময় গাড়ি দেখে ও কাগজপত্র ব্যক্তিগতভাবে যাচাই করুন।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Prices</h2><p className="mt-2">Asking prices are shown on car listings. Parts prices are confirmed on enquiry only — the catalogue never lists a price we cannot honour. Final prices are agreed with us on WhatsApp before any deal.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">দাম</h2><p className="mt-2">গাড়ির তালিকায় চাওয়া দাম দেখানো হয়। যন্ত্রাংশের দাম শুধু অনুসন্ধানে নিশ্চিত হয় — ক্যাটালগে এমন দাম কখনো দেওয়া হয় না যা আমরা দিতে পারি না। চুক্তির আগে চূড়ান্ত দাম WhatsApp-এ আমাদের সাথে মিলিয়ে নেওয়া হয়।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Showroom directory</h2><p className="mt-2">The directory lists Uttara showrooms from public Google Maps data (November 2026). Details may have changed since then — call the showroom ahead to confirm hours and availability. KZ MOTORS does not own or operate the listed showrooms.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">শোরুম ডিরেক্টরি</h2><p className="mt-2">ডিরেক্টরিতে পাবলিক Google Maps তথ্য (নভেম্বর ২০২৬) থেকে উত্তরার শোরুম তালিকাভুক্ত। তার পর থেকে তথ্য বদলে থাকতে পারে — সময় ও গাড়ির আছে-নেই নিশ্চিত করতে আগে শোরুমে কল করুন। তালিকাভুক্ত শোরুমগুলো KZ MOTORS-এর মালিকানাধীন বা পরিচালিত নয়।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Auctions</h2><p className="mt-2">No live auctions are running yet. When auctions open, their rules (starting bid, reserve, anti-sniping) will be shown on the auction page before bidding starts.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">নিলাম</h2><p className="mt-2">এখনো কোনো লাইভ নিলাম চলছে না। নিলাম খোলার পর বিডিং শুরুর আগে তার নিয়ম (শুরুর বিড, রিজার্ভ, অ্যান্টি-স্নাইপিং) নিলাম পাতায় দেখানো হবে।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Acceptable use</h2><p className="mt-2">Do not misuse the site — no scraping of the showroom directory for spam, no false enquiries, no attempt to interfere with the service. We may block abusive use.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">ব্যবহারের নিয়ম</h2><p className="mt-2">সাইটের অপব্যবহার করবেন না — স্প্যামের জন্য শোরুম ডিরেক্টরি স্ক্র্যাপিং নয়, মিথ্যা অনুসন্ধান নয়, সেবায় হস্তক্ষেপের চেষ্টা নয়। অপব্যবহার আমরা বন্ধ করতে পারি।</p></>}
          />
        </section>
        <section>
          <T
            en={<><h2 className="text-lg font-bold text-primary">Contact</h2><p className="mt-2">Questions about these terms? Message KZ MOTORS on WhatsApp at +880 1625-222458, or see the{" "}<Link href="/privacy" className="font-semibold text-crimson hover:underline">Privacy</Link>{" "}page.</p></>}
            bn={<><h2 className="text-lg font-bold text-primary">যোগাযোগ</h2><p className="mt-2">এই শর্ত সম্পর্কে প্রশ্ন? WhatsApp-এ +880 1625-222458 নম্বরে KZ MOTORS-এ বার্তা দিন, অথবা{" "}<Link href="/privacy" className="font-semibold text-crimson hover:underline">গোপনীয়তা</Link>{" "}পাতাটি দেখুন।</p></>}
          />
        </section>
      </div>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary"><T en="Live auctions" bn="লাইভ নিলাম" /></h2><p className="mt-3"><T en={<>Bidding requires a signed-in account. Every bid is a real commitment to purchase at that amount if you win. Auctions run on server time; a bid in the final 30 seconds extends the auction by 60 seconds (anti-sniping). The highest valid bid at closing wins; if a reserve was set and not met, or there are no bids, the auction ends without a sale. Sellers, showroom members and KZ MOTORS operators cannot bid on their own lots. Settlement is arranged directly with KZ MOTORS on WhatsApp — no online payment is offered on this site. Scheduled or live auctions may be cancelled by KZ MOTORS before they close; every auction action is audited and nothing is hard-deleted.</>} bn={<>বিড দিতে সাইন-ইন অ্যাকাউন্ট লাগবে। প্রতিটি বিড জিতলে সেই পরিমাণে কেনার বাস্তব প্রতিশ্রুতি। নিলাম সার্ভার সময়ে চলে; শেষ ৩০ সেকেন্ডের বিড নিলাম ৬০ সেকেন্ড বাড়ায় (অ্যান্টি-স্নাইপিং)। বন্ধের সময় সর্বোচ্চ বৈধ বিড জিতে; রিজার্ভ ঠিক থাকলেও না মিললে, বা কোনো বিড না থাকলে, নিলাম বিক্রি ছাড়াই শেষ হয়। বিক্রেতা, শোরুম সদস্য ও KZ MOTORS অপারেটররা নিজের লটে বিড দিতে পারবেন না। সেটেলমেন্ট সরাসরি KZ MOTORS-এর সাথে WhatsApp-এ নিশ্চিত হয় — এই সাইটে কোনো অনলাইন পেমেন্ট নেই। নির্ধারিত বা লাইভ নিলাম বন্ধ হওয়ার আগে KZ MOTORS বাতিল করতে পারে; প্রতিটি নিলাম-কার্যক্রম অডিট হয় এবং কিছুই হার্ড-ডিলিট হয় না।</>} /></p></section>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary"><T en="Invited showroom portal" bn="আমন্ত্রিত শোরুম পোর্টাল" /></h2><p className="mt-3"><T en={<>Portal access requires an administrator invitation to an existing account. Use only the showroom workspaces assigned to you. Owners may edit the private showroom profile; owners and staff may manage their assigned inventory and inquiry workflow. Publish only verified listing facts and use buyer contact details only to respond to their inquiry. Do not publish private contact details, exact street addresses, chassis/engine numbers or owner-identifying information in listing text or photos. Registration plates may appear in car photos under the owner’s policy. Access can be revoked and changes are audited. Photo upload/review remains with KZ MOTORS.</>} bn={<>পোর্টাল প্রবেশের জন্য বিদ্যমান অ্যাকাউন্টে প্রশাসকের আমন্ত্রণ লাগবে। শুধু আপনাকে বরাদ্দ শোরুম ওয়ার্কস্পেস ব্যবহার করুন। মালিকরা ব্যক্তিগত শোরুম প্রোফাইল সম্পাদনা করতে পারেন; মালিক ও কর্মীরা বরাদ্দ ইনভেন্টরি ও অনুসন্ধান-কাজ পরিচালনা করতে পারেন। শুধু যাচাইকৃত তালিকার তথ্য প্রকাশ করুন এবং ক্রেতার যোগাযোগের তথ্য শুধু তার অনুসন্ধানের উত্তর দিতে ব্যবহার করুন। তালিকার লেখা বা ছবিতে ব্যক্তিগত যোগাযোগ, সুনির্দিষ্ট ঠিকানা, চেসিস/ইঞ্জিন নম্বর বা মালিক-চিহ্নিত তথ্য প্রকাশ করবেন না। মালিকের নীতি অনুযায়ী গাড়ির ছবিতে নিবন্ধন প্লেট থাকতে পারে। প্রবেশ প্রত্যাহারযোগ্য এবং পরিবর্তন অডিট হয়। ছবি আপলোড/পর্যালোচনা KZ MOTORS-এর কাছে থাকে।</>} /></p></section>
      <section className="mt-8 text-sm leading-relaxed text-secondary"><h2 className="text-lg font-bold text-primary"><T en="Website enquiries" bn="ওয়েবসাইটের অনুরোধ" /></h2><p className="mt-3"><T en={<>Submitting a form creates a request, not an order, reservation, valuation or promise of availability. Provide only your own contact details. No checkout or payment is offered. Automated alerts can be delayed; use WhatsApp for urgent requests. Repeated or abusive requests may be rate limited.</>} bn={<>ফর্ম জমা দেওয়া কোনো অর্ডার বা বুকিং নয়। নিজের যোগাযোগের তথ্য দিন। অনলাইন পেমেন্ট নেই। জরুরি প্রয়োজনে WhatsApp করুন। অতিরিক্ত অনুরোধ সাময়িকভাবে সীমিত হতে পারে।</>} /></p></section>
    </main>
  );
}
