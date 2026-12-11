"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { LogoMark } from "@/components/Logo";
import { useLanguage } from "@/context/AppContext";

/**
 * Set a new password after following a recovery link.
 *
 * Reached from /auth/confirm, which verifies the emailed token and signs
 * the user in with a short recovery session. If there is no session
 * (link expired, already used, or opened in another browser), the page
 * says so and points back to the login page to request a fresh link.
 */
function ResetPasswordForm() {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setSessionChecked(true);
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      setHasSession(Boolean(data.user));
      setSessionChecked(true);
    });
  }, []);

  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          {bn ? "সাইন-ইন এখনো সেট হয়নি" : "Sign-in is not set up yet"}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          {bn ? "এই ডিপ্লয়মেন্টে Supabase Auth কনফিগার করা নেই।" : "Supabase Auth is not configured on this deployment yet."}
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

  if (!sessionChecked) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-muted">
        {bn ? "রিসেট লিংক যাচাই হচ্ছে…" : "Checking your reset link…"}
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          {bn ? "রিসেট লিংকের মেয়াদ শেষ বা ইতিমধ্যে ব্যবহৃত হয়েছে" : "This reset link has expired or was already used"}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          {bn
            ? "রিসেট লিংক একবারই কাজ করে এবং ৬০ মিনিট থাকে। সাইন-ইন পাতা থেকে নতুন লিংক নিন এবং এই ব্রাউজারে খুলুন।"
            : "Reset links work once and last 60 minutes. Request a fresh one from the sign-in page and open it in this browser."}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          {bn ? "সাইন-ইনে ফিরে যান" : "Back to sign-in"}
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-lg border border-subtle bg-surface p-6 text-center">
        <p className="text-base font-bold text-primary">
          {bn ? "আপনার পাসওয়ার্ড সেট হয়েছে" : "Your password is set"}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          {bn
            ? "অ্যাডমিন কনসোল খুলতে ইমেইল ও নতুন পাসওয়ার্ড দিয়ে সাইন ইন করুন।"
            : "Sign in with your email and the new password to open the admin console."}
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          {bn ? "এখনই সাইন ইন" : "Sign in now"}
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(bn ? "কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড বেছে নিন।" : "Choose a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError(bn ? "দুটি পাসওয়ার্ড মিলছে না।" : "The two passwords do not match.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    if (!supabase) {
      setError("Sign-in is not configured on this deployment.");
      setBusy(false);
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });
    setBusy(false);
    if (updateError) {
      setError(
        bn
          ? "পাসওয়ার্ড সেট করা যায়নি — লিংকের মেয়াদ শেষ থাকতে পারে। সাইন-ইন পাতা থেকে নতুন লিংক নিন।"
          : "Could not set the password — the link may have expired. Request a fresh one from the sign-in page.",
      );
      return;
    }
    setDone(true);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-subtle bg-surface p-6"
    >
      <label className="block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          {bn ? "নতুন পাসওয়ার্ড" : "New password"}
        </span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      <label className="mt-4 block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          {bn ? "পাসওয়ার্ড নিশ্চিত করুন" : "Confirm new password"}
        </span>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder={bn ? "আবার লিখুন" : "Type it again"}
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-crimson/40 bg-crimson/10 px-3 py-2.5 text-sm font-semibold text-crimson"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-lg bg-crimson px-4 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-hover disabled:opacity-60"
      >
        {busy ? (bn ? "পাসওয়ার্ড সেট হচ্ছে…" : "Setting password…") : bn ? "নতুন পাসওয়ার্ড সেট করুন" : "Set new password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-4 py-12">
      <LogoMark size={64} />
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-primary">
        {bn ? "নতুন পাসওয়ার্ড সেট করুন" : "Set a new password"}
      </h1>
      <p className="mt-1 text-center text-sm text-secondary">
        {bn ? "আপনার KZ MOTORS অ্যাডমিন অ্যাকাউন্টের জন্য" : "For your KZ MOTORS admin account"}
      </p>
      <div className="mt-6 w-full">
        <Suspense
          fallback={
            <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-muted">
              {bn ? "লোড হচ্ছে…" : "Loading…"}
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </div>
      <Link
        href="/login"
        className="mt-6 text-sm font-semibold text-secondary hover:text-primary hover:underline"
      >
        {bn ? "← সাইন-ইনে ফিরে যান" : "← Back to sign-in"}
      </Link>
    </main>
  );
}
