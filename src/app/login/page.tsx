"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { LogoMark } from "@/components/Logo";
import { useLanguage } from "@/context/AppContext";

/**
 * Sign-in page (Supabase Auth, email + password). No accounts are
 * created here and none exist yet — the first admin user is created by
 * the parent/kz in the Supabase dashboard (see
 * docs/supabase-setup-2026-12-02.md). After sign-in the user is sent
 * to ?next= (default /admin).
 */
function LoginForm() {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next") || "/admin";
  const next = /^\/(?:admin|dashboard\/showroom|auctions)(?:[/?]|$)/.test(requestedNext) && !requestedNext.includes("\\") ? requestedNext : "/admin";
  const errorParam = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorKey, setErrorKey] = useState<string | null>(
    errorParam === "not-admin"
      ? "not-admin"
      : errorParam === "reset-link"
        ? "reset-link"
        : null,
  );
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(
    errorParam === "reset-link",
  );
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          {bn ? "সাইন-ইন এখনো সেট হয়নি" : "Sign-in is not set up yet"}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          {bn
            ? "এই ডিপ্লয়মেন্টে Supabase Auth এখনো কনফিগার করা হয়নি। প্রজেক্ট সংযুক্ত হলে অ্যাডমিন কনসোল খুলবে — সেটআপ ডক দেখুন।"
            : "Supabase Auth is not configured on this deployment yet. The admin console unlocks once the project is connected — see the setup doc."}
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          {bn ? "হোমপেজে ফিরে যান" : "Back to homepage"}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorKey(null);
    setBusy(true);
    const supabase = createClient();
    if (!supabase) {
      setErrorKey("not-configured");
      setBusy(false);
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (signInError) {
      setErrorKey("signin-failed");
      return;
    }
    router.push(next);
    router.refresh();
  };

  const handleForgot = async (e: FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotBusy(true);
    const supabase = createClient();
    if (!supabase) {
      setForgotError("not-configured");
      setForgotBusy(false);
      return;
    }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      forgotEmail.trim(),
      { redirectTo: `${window.location.origin}/auth/confirm` },
    );
    setForgotBusy(false);
    if (resetError) {
      setForgotError("send-failed");
      return;
    }
    setForgotSent(true);
  };

  return (
    <>
    <form onSubmit={handleSubmit} className="rounded-lg border border-subtle bg-surface p-6">
      <label className="block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          {bn ? "ইমেইল" : "Email"}
        </span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      <label className="mt-4 block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          {bn ? "পাসওয়ার্ড" : "Password"}
        </span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={bn ? "আপনার পাসওয়ার্ড" : "Your password"}
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      {errorKey ? (
        <p role="alert" className="mt-4 rounded-lg border border-crimson/40 bg-crimson/10 px-3 py-2.5 text-sm font-semibold text-crimson">
          {errorKey === "not-admin"
            ? bn
              ? "সাইন-ইন করা আছে কিন্তু অ্যাকাউন্টে অ্যাডমিন ভূমিকা নেই।"
              : "That account is signed in but does not have an admin role."
            : errorKey === "reset-link"
              ? bn
                ? "রিসেট লিংকের মেয়াদ শেষ বা ইতিমধ্যে ব্যবহৃত হয়েছে — নিচে নতুন অনুরোধ করুন।"
                : "That reset link expired or was already used — request a fresh one below."
              : errorKey === "not-configured"
                ? bn
                  ? "এই ডিপ্লয়মেন্টে সাইন-ইন কনফিগার করা নেই।"
                  : "Sign-in is not configured on this deployment."
                : bn
                  ? "সাইন ইন করা যায়নি — ইমেইল ও পাসওয়ার্ড মিলিয়ে আবার চেষ্টা করুন।"
                  : "Could not sign in — check the email and password and try again."}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-lg bg-crimson px-4 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-hover disabled:opacity-60"
      >
        {busy ? (bn ? "সাইন ইন হচ্ছে…" : "Signing in…") : bn ? "সাইন ইন" : "Sign in"}
      </button>
      <p className="mt-4 text-center text-xs leading-relaxed text-muted">
        {bn
          ? "শুধু অ্যাডমিন ও শোরুম মালিকদের জন্য। এখনো অ্যাকাউন্ট নেই? অ্যাকাউন্ট তৈরি করেন KZ MOTORS টিম — কোনো পাবলিক সাইন-আপ নেই।"
          : "Admins and showroom owners only. No account yet? Accounts are created by the KZ MOTORS team — there is no public sign-up."}
      </p>
    </form>
    <div className="mt-4 text-center">
      {!showForgot ? (
        <button
          type="button"
          onClick={() => setShowForgot(true)}
          className="text-sm font-semibold text-secondary hover:text-primary hover:underline"
        >
          {bn ? "পাসওয়ার্ড ভুলে গেছেন?" : "Forgot password?"}
        </button>
      ) : forgotSent ? (
        <p className="rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-secondary">
          {bn
            ? "ইনবক্স দেখুন — রিসেট লিংক আসছে (৬০ মিনিট বৈধ)।"
            : "Check your inbox — a reset link is on its way (valid 60 minutes)."}
        </p>
      ) : (
        <form
          onSubmit={handleForgot}
          className="rounded-lg border border-subtle bg-surface p-4 text-left"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
              {bn ? "রিসেট লিংকের জন্য ইমেইল" : "Email for the reset link"}
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
            />
          </label>
          {forgotError ? (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-crimson/40 bg-crimson/10 px-3 py-2 text-sm font-semibold text-crimson"
            >
              {forgotError === "not-configured"
                ? bn
                  ? "এই ডিপ্লয়মেন্টে সাইন-ইন কনফিগার করা নেই।"
                  : "Sign-in is not configured on this deployment."
                : bn
                  ? "রিসেট লিংক পাঠানো যায়নি — ইমেইল মিলিয়ে আবার চেষ্টা করুন।"
                  : "Could not send the reset link — check the email and try again."}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={forgotBusy}
            className="mt-3 w-full rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover disabled:opacity-60"
          >
            {forgotBusy ? (bn ? "পাঠানো হচ্ছে…" : "Sending…") : bn ? "রিসেট লিংক পাঠান" : "Send reset link"}
          </button>
        </form>
      )}
    </div>
    </>
  );
}

export default function LoginPage() {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-4 py-12">
      <LogoMark size={64} />
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-primary">
        {bn ? "KZ MOTORS-এ সাইন ইন করুন" : "Sign in to KZ MOTORS"}
      </h1>
      <p className="mt-1 text-center text-sm text-secondary">
        {bn ? "অ্যাডমিন কনসোল ও শোরুম পোর্টাল" : "Admin console and showroom portal"}
      </p>
      <div className="mt-6 w-full">
        <Suspense
          fallback={
            <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-muted">
              {bn ? "সাইন-ইন লোড হচ্ছে…" : "Loading sign-in…"}
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
      <Link href="/" className="mt-6 text-sm font-semibold text-secondary hover:text-primary hover:underline">
        {bn ? "← হোমপেজে ফিরে যান" : "← Back to homepage"}
      </Link>
    </main>
  );
}
