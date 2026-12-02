import { PageSkeleton } from "@/components/BrandedError";

/** Root loading skeleton for route transitions. */
export default function Loading() {
  return <PageSkeleton lines={6} />;
}
