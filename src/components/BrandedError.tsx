import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { T } from "@/components/T";

/**
 * Shared branded error / 404 / loading shell (Garage HUD). Used by
 * error.tsx, global-error.tsx, not-found.tsx and the loading skeletons
 * so a failure never shows Next's bare white error page (the React
 * #185 lesson from 2 Dec 2026).
 */
export function BrandedError({
  code,
  title,
  copy,
  action,
}: {
  code: React.ReactNode;
  title: React.ReactNode;
  copy: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-canvas px-4 py-16">
      <div className="w-full max-w-xl text-center">
        <div className="flex justify-center">
          <LogoMark size={72} />
        </div>
        <p className="mt-6 font-mono text-sm font-bold uppercase tracking-[0.22em] text-crimson tabular-nums">
          {code}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-secondary sm:text-base">
          {copy}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {action}
          <Link
            href="/"
            className="rounded-lg bg-crimson px-5 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
          >
            <T en="Back to homepage" bn="হোমপেজে ফিরে যান" />
          </Link>
          <Link
            href="/cars"
            className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson"
          >
            <T en="Browse cars" bn="গাড়ি দেখুন" />
          </Link>
        </div>
      </div>
    </main>
  );
}

/** Skeleton blocks for loading.tsx files. */
export function PageSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <main className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6">
      <div className="h-9 w-64 rounded-lg bg-surface" />
      <div className="mt-3 h-4 w-96 max-w-full rounded bg-surface" />
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-64 rounded-lg border border-subtle bg-surface"
          />
        ))}
      </div>
      <p className="sr-only"><T en="Loading…" bn="লোড হচ্ছে…" /></p>
    </main>
  );
}
