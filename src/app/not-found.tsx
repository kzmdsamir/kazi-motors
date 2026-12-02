import Link from "next/link";
import { BrandedError } from "@/components/BrandedError";

/** Branded 404 — reached by notFound() on bad car/showroom slugs. */
export default function NotFound() {
  return (
    <BrandedError
      code="404 — Not found"
      title="This page is not on the lot"
      copy="The car, showroom or page you asked for does not exist — it may have been sold, removed, or the link may be mistyped. The cars and showrooms below are all real."
      action={
        <Link
          href="/showrooms"
          className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson"
        >
          Browse showrooms
        </Link>
      }
    />
  );
}
