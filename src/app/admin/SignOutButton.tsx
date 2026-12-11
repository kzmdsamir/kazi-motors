"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/context/AppContext";

/** Signs the admin out (Supabase Auth) and returns to the homepage. */
export function SignOutButton() {
  const router = useRouter();
  const { lang } = useLanguage();
  return (
    <button
      type="button"
      onClick={async () => {
        const supabase = createClient();
        await supabase?.auth.signOut();
        router.push("/");
        router.refresh();
      }}
      className="rounded-lg border border-subtle bg-surface px-4 py-2 text-sm font-bold text-primary transition hover:border-crimson"
    >
      {lang === "bn" ? "সাইন আউট" : "Sign out"}
    </button>
  );
}
