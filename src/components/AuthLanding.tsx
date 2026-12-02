"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Catches Supabase email links that land on an ordinary page instead of
 * /auth/confirm.
 *
 * A recovery email's redirect target is the project's Site URL, so the
 * browser can arrive at the homepage (or any page) carrying the session
 * in the URL — a PKCE `code`, a `token_hash` + `type`, or an
 * `access_token` hash — instead of landing on /auth/confirm. This
 * component runs on every page, looks for those markers, turns them
 * into a session, and sends the user to /auth/reset-password to choose
 * a new password. Ordinary page loads have none of these markers and
 * are left completely alone.
 */
export function AuthLanding() {
  const router = useRouter();

  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const code = search.get("code");
    const tokenHash = search.get("token_hash");
    const type = search.get("type") ?? hash.get("type");
    const accessToken = hash.get("access_token");

    if (!code && !tokenHash && !accessToken) return;

    const supabase = createClient();
    if (!supabase) {
      router.replace("/login?error=reset-link");
      return;
    }

    (async () => {
      // A session may already be in place (auto-detected from the URL).
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        router.replace("/auth/reset-password");
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        router.replace(
          error ? "/login?error=reset-link" : "/auth/reset-password",
        );
        return;
      }

      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as
            | "signup"
            | "invite"
            | "magiclink"
            | "recovery"
            | "email_change"
            | "email",
        });
        router.replace(
          error ? "/login?error=reset-link" : "/auth/reset-password",
        );
        return;
      }

      if (accessToken) {
        const refreshToken = hash.get("refresh_token") ?? "";
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        router.replace(
          error ? "/login?error=reset-link" : "/auth/reset-password",
        );
        return;
      }

      router.replace("/login?error=reset-link");
    })();
  }, [router]);

  return null;
}
