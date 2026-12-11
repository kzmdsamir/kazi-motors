import Link from "next/link";
import { BrandedError } from "@/components/BrandedError";
import { T } from "@/components/T";

/** Branded 404 — reached by notFound() on bad car/showroom slugs. */
export default function NotFound() {
  return (
    <BrandedError
      code="404 — Not found"
      title={<T en="This page is not on the lot" bn="এই পাতাটি লটে নেই" />}
      copy={<T en="The car, showroom or page you asked for does not exist — it may have been sold, removed, or the link may be mistyped. The cars and showrooms below are all real." bn="আপনি যে গাড়ি, শোরুম বা পাতাটি চেয়েছেন তা নেই — বিক্রি হয়ে গেছে, সরিয়ে ফেলা হয়েছে বা লিংকটি ভুল হতে পারে। নিচের গাড়ি ও শোরুমগুলো সবই বাস্তব।" />}
      action={
        <Link
          href="/showrooms"
          className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson"
        >
          <T en="Browse showrooms" bn="শোরুম দেখুন" />
        </Link>
      }
    />
  );
}
