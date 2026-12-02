import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Email-link confirmation handler (Supabase Auth, PKCE / token-hash flow).
 *
 * Supabase recovery emails link here as
 *   /auth/confirm?token_hash=<hash>&type=recovery
 * (built from the project's Site URL + this path). Verifying the token
 * signs the user in with a short recovery session, then sends them to
 * /auth/reset-password to choose a new password. Older `code` links are
 * exchanged the same way. Any failure (expired/used link, no token)
 * sends the user back to /login with an error flag — the login page
 * explains it and offers a fresh reset link.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/auth/reset-password";

  const failure = new URL("/login?error=reset-link", request.url);
  const supabase = await createClient();
  if (!supabase) return NextResponse.redirect(failure);

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) return NextResponse.redirect(failure);
    // Recovery links always land on the set-password page; other link
    // types (invite, magic link, …) go to `next`.
    const dest = type === "recovery" ? "/auth/reset-password" : next;
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(failure);
    return NextResponse.redirect(new URL(next, request.url));
  }

  return NextResponse.redirect(failure);
}
