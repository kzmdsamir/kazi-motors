"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { LogoMark } from "@/components/Logo";

/**
 * Sign-in page (Supabase Auth, email + password). No accounts are
 * created here and none exist yet — the first admin user is created by
 * the parent/kz in the Supabase dashboard (see
 * docs/supabase-setup-2026-12-02.md). After sign-in the user is sent
 * to ?next= (default /admin).
 */
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next") || "/admin";
  const next = /^\/(?:admin|dashboard\/showroom|auctions)(?:[/?]|$)/.test(requestedNext) && !requestedNext.includes("\\") ? requestedNext : "/admin";
  const errorParam = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    errorParam === "not-admin"
      ? "That account is signed in but does not have an admin role."
      : errorParam === "reset-link"
        ? "That reset link expired or was already used — request a fresh one below."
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
          Sign-in is not set up yet
        </p>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Supabase Auth is not configured on this deployment yet. The admin
          console unlocks once the project is connected — see the setup doc.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover"
        >
          Back to homepage
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const supabase = createClient();
    if (!supabase) {
      setError("Sign-in is not configured on this deployment.");
      setBusy(false);
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (signInError) {
      setError("Could not sign in — check the email and password and try again.");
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
      setForgotError("Sign-in is not configured on this deployment.");
      setForgotBusy(false);
      return;
    }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      forgotEmail.trim(),
      { redirectTo: `${window.location.origin}/auth/confirm` },
    );
    setForgotBusy(false);
    if (resetError) {
      setForgotError(
        "Could not send the reset link — check the email and try again.",
      );
      return;
    }
    setForgotSent(true);
  };

  return (
    <>
    <form onSubmit={handleSubmit} className="rounded-lg border border-subtle bg-surface p-6">
      <label className="block">
        <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
          Email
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
          Password
        </span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          className="w-full rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:border-crimson focus:outline-none"
        />
      </label>
      {error ? (
        <p role="alert" className="mt-4 rounded-lg border border-crimson/40 bg-crimson/10 px-3 py-2.5 text-sm font-semibold text-crimson">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full rounded-lg bg-crimson px-4 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-hover disabled:opacity-60"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p className="mt-4 text-center text-xs leading-relaxed text-muted">
        Admins and showroom owners only. No account yet? Accounts are created
        by the KZ MOTORS team — there is no public sign-up.
      </p>
    </form>
    <div className="mt-4 text-center">
      {!showForgot ? (
        <button
          type="button"
          onClick={() => setShowForgot(true)}
          className="text-sm font-semibold text-secondary hover:text-primary hover:underline"
        >
          Forgot password?
        </button>
      ) : forgotSent ? (
        <p className="rounded-lg border border-subtle bg-elevated px-3 py-2.5 text-sm text-secondary">
          Check your inbox — a reset link is on its way (valid 60 minutes).
        </p>
      ) : (
        <form
          onSubmit={handleForgot}
          className="rounded-lg border border-subtle bg-surface p-4 text-left"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted">
              Email for the reset link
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
              {forgotError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={forgotBusy}
            className="mt-3 w-full rounded-lg bg-crimson px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-hover disabled:opacity-60"
          >
            {forgotBusy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
    </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-4 py-12">
      <LogoMark size={64} />
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-primary">
        Sign in to KZ MOTORS
      </h1>
      <p className="mt-1 text-center text-sm text-secondary">
        Admin console and showroom portal
      </p>
      <div className="mt-6 w-full">
        <Suspense
          fallback={
            <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-muted">
              Loading sign-in…
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
      <Link href="/" className="mt-6 text-sm font-semibold text-secondary hover:text-primary hover:underline">
        ← Back to homepage
      </Link>
    </main>
  );
}
